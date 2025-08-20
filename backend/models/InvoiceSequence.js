/**
 * InvoiceSequence Model
 * Manages invoice numbering sequences with support for demo and custom formats
 */

const { DataTypes } = require('sequelize');
const { sequelize } = require('../database/connection');

const InvoiceSequence = sequelize.define('InvoiceSequence', {
  id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true
  },
  sequence_type: {
    type: DataTypes.ENUM('demo', 'custom', 'auto', 'date_based', 'manual'),
    allowNull: false,
    defaultValue: 'custom',
    comment: 'Type of invoice numbering sequence'
  },
  prefix: {
    type: DataTypes.STRING(16),
    allowNull: false,
    defaultValue: 'INV',
    comment: 'Invoice number prefix (max 16 characters)'
  },
  current_number: {
    type: DataTypes.INTEGER,
    allowNull: false,
    defaultValue: 0,
    comment: 'Current sequence number'
  },
  format: {
    type: DataTypes.STRING(100),
    allowNull: false,
    defaultValue: '{prefix}-{year}-{number:4}',
    comment: 'Invoice number format template'
  },
  separator: {
    type: DataTypes.STRING(5),
    allowNull: false,
    defaultValue: '-',
    comment: 'Separator character for invoice number parts'
  },
  reset_frequency: {
    type: DataTypes.ENUM('never', 'yearly', 'monthly', 'daily'),
    allowNull: false,
    defaultValue: 'yearly',
    comment: 'How often to reset the sequence number'
  },
  last_reset_date: {
    type: DataTypes.DATE,
    allowNull: true,
    comment: 'Last date when sequence was reset'
  },
  allow_manual_override: {
    type: DataTypes.BOOLEAN,
    allowNull: false,
    defaultValue: true,
    comment: 'Whether manual invoice number override is allowed'
  },
  manual_override_format: {
    type: DataTypes.STRING(100),
    allowNull: true,
    comment: 'Format for manual override numbers'
  },
  is_active: {
    type: DataTypes.BOOLEAN,
    allowNull: false,
    defaultValue: true,
    comment: 'Whether this sequence is currently active'
  },
  company_id: {
    type: DataTypes.INTEGER,
    allowNull: true,
    references: {
      model: 'companies',
      key: 'id'
    },
    comment: 'Company this sequence belongs to'
  }
}, {
  tableName: 'invoice_sequences',
  timestamps: true,
  createdAt: 'created_at',
  updatedAt: 'updated_at',
  hooks: {
    beforeCreate: async (sequence) => {
      // Ensure only one active sequence per company
      if (sequence.is_active) {
        await InvoiceSequence.update(
          { is_active: false },
          { 
            where: { 
              company_id: sequence.company_id || null,
              is_active: true 
            } 
          }
        );
      }
    },
    beforeUpdate: async (sequence) => {
      // Ensure only one active sequence per company
      if (sequence.is_active && sequence.changed('is_active')) {
        await InvoiceSequence.update(
          { is_active: false },
          { 
            where: { 
              company_id: sequence.company_id || null,
              is_active: true,
              id: { [require('sequelize').Op.ne]: sequence.id }
            } 
          }
        );
      }
    }
  }
});

/**
 * Generate next invoice number with enhanced race condition protection
 * @param {number|null} companyId - Company ID (null for global)
 * @param {string|null} manualNumber - Manual override number
 * @param {number} maxRetries - Maximum retry attempts for race conditions
 * @returns {Promise<string>} - Generated invoice number
 */
InvoiceSequence.generateNextNumber = async function(companyId = null, manualNumber = null, maxRetries = 3) {
  let attempt = 0;

  while (attempt < maxRetries) {
    const transaction = await sequelize.transaction({
      isolationLevel: sequelize.Transaction.ISOLATION_LEVELS.SERIALIZABLE
    });

    try {
      // Find active sequence for company with exclusive lock
      const sequence = await InvoiceSequence.findOne({
        where: {
          company_id: companyId,
          is_active: true
        },
        transaction,
        lock: sequelize.Transaction.LOCK.UPDATE
      });

      if (!sequence) {
        await transaction.rollback();
        throw new Error('No active invoice sequence found');
      }

      // Handle manual override
      if (manualNumber && sequence.allow_manual_override) {
        // Validate manual number format
        if (manualNumber.length > 16) {
          await transaction.rollback();
          throw new Error('Manual invoice number cannot exceed 16 characters');
        }

        // Check for duplicates with lock
        const existingInvoice = await require('./Invoice').findOne({
          where: { invoice_number: manualNumber },
          transaction,
          lock: sequelize.Transaction.LOCK.SHARE
        });

        if (existingInvoice) {
          await transaction.rollback();
          throw new Error('Invoice number already exists');
        }

        await transaction.commit();
        return manualNumber;
      }

      // Check if sequence needs to be reset
      const shouldReset = InvoiceSequence.shouldResetSequence(sequence);
      if (shouldReset) {
        await sequence.update({
          current_number: 0,
          last_reset_date: new Date()
        }, { transaction });
      }

      // Increment the sequence number atomically
      const nextNumber = sequence.current_number + 1;

      // Use raw SQL for atomic increment to prevent race conditions
      await sequelize.query(
        'UPDATE invoice_sequences SET current_number = current_number + 1 WHERE id = ? AND current_number = ?',
        {
          replacements: [sequence.id, sequence.current_number],
          type: sequelize.QueryTypes.UPDATE,
          transaction
        }
      );

      // Verify the update was successful
      const updatedSequence = await InvoiceSequence.findByPk(sequence.id, {
        transaction,
        lock: sequelize.Transaction.LOCK.SHARE
      });

      if (updatedSequence.current_number !== nextNumber) {
        // Race condition detected, retry
        await transaction.rollback();
        attempt++;

        if (attempt >= maxRetries) {
          throw new Error('Failed to generate invoice number after maximum retries due to race conditions');
        }

        // Wait a small random amount before retrying
        await new Promise(resolve => setTimeout(resolve, Math.random() * 100));
        continue;
      }

      // Generate invoice number based on format
      const invoiceNumber = InvoiceSequence.formatInvoiceNumber(
        sequence.format,
        sequence.prefix,
        nextNumber,
        sequence.separator
      );

      // Final check for duplicate invoice numbers
      const duplicateCheck = await require('./Invoice').findOne({
        where: { invoice_number: invoiceNumber },
        transaction,
        lock: sequelize.Transaction.LOCK.SHARE
      });

      if (duplicateCheck) {
        await transaction.rollback();
        throw new Error(`Generated invoice number ${invoiceNumber} already exists`);
      }

      await transaction.commit();
      return invoiceNumber;

    } catch (error) {
      await transaction.rollback();

      // If it's a serialization failure or deadlock, retry
      if (error.name === 'SequelizeDatabaseError' &&
          (error.message.includes('deadlock') ||
           error.message.includes('serialization') ||
           error.message.includes('concurrent'))) {
        attempt++;

        if (attempt >= maxRetries) {
          throw new Error(`Failed to generate invoice number after ${maxRetries} attempts: ${error.message}`);
        }

        // Wait before retrying
        await new Promise(resolve => setTimeout(resolve, Math.random() * 200));
        continue;
      }

      // For other errors, don't retry
      throw error;
    }
  }

  throw new Error('Failed to generate invoice number after maximum retries');
};

/**
 * Check if sequence should be reset based on frequency
 * @param {InvoiceSequence} sequence - Sequence instance
 * @returns {boolean} - Whether sequence should be reset
 */
InvoiceSequence.shouldResetSequence = function(sequence) {
  if (sequence.reset_frequency === 'never') {
    return false;
  }

  const now = new Date();
  const lastReset = sequence.last_reset_date ? new Date(sequence.last_reset_date) : null;

  if (!lastReset) {
    return true; // First time, should reset
  }

  switch (sequence.reset_frequency) {
    case 'yearly':
      return now.getFullYear() > lastReset.getFullYear();
    case 'monthly':
      return now.getFullYear() > lastReset.getFullYear() ||
             (now.getFullYear() === lastReset.getFullYear() && now.getMonth() > lastReset.getMonth());
    case 'daily':
      return now.toDateString() !== lastReset.toDateString();
    default:
      return false;
  }
};

/**
 * Format invoice number based on template
 * @param {string} format - Format template
 * @param {string} prefix - Invoice prefix
 * @param {number} number - Sequence number
 * @param {string} separator - Separator character
 * @returns {string} - Formatted invoice number
 */
InvoiceSequence.formatInvoiceNumber = function(format, prefix, number, separator = '-') {
  const now = new Date();
  const year = now.getFullYear();
  const shortYear = String(year).slice(-2);
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');

  return format
    .replace('{prefix}', prefix)
    .replace('{year}', year)
    .replace('{short_year}', shortYear)
    .replace('{month}', month)
    .replace('{day}', day)
    .replace('{separator}', separator)
    .replace(/{number:(\d+)}/g, (match, digits) => {
      return String(number).padStart(parseInt(digits), '0');
    })
    .replace('{number}', number);
};

/**
 * Validate invoice number format
 * @param {string} format - Format string to validate
 * @returns {object} - Validation result
 */
InvoiceSequence.validateFormat = function(format) {
  const validTokens = ['{prefix}', '{year}', '{short_year}', '{month}', '{day}', '{separator}', '{number}'];
  const numberPatternRegex = /{number:\d+}/g;

  // Check for valid tokens
  let hasValidTokens = false;
  for (const token of validTokens) {
    if (format.includes(token)) {
      hasValidTokens = true;
      break;
    }
  }

  // Check for number patterns
  if (numberPatternRegex.test(format)) {
    hasValidTokens = true;
  }

  if (!hasValidTokens) {
    return {
      isValid: false,
      error: 'Format must contain at least one valid token'
    };
  }

  // Check format length
  if (format.length > 100) {
    return {
      isValid: false,
      error: 'Format cannot exceed 100 characters'
    };
  }

  return { isValid: true };
};

/**
 * Create default demo sequence
 * @param {number|null} companyId - Company ID
 * @returns {Promise<InvoiceSequence>} - Created sequence
 */
InvoiceSequence.createDemoSequence = async function(companyId = null) {
  return await InvoiceSequence.create({
    sequence_type: 'demo',
    prefix: 'INV-DEMO',
    current_number: 0,
    format: '{prefix}{separator}{number:3}',
    separator: '-',
    reset_frequency: 'never',
    is_active: true,
    company_id: companyId
  });
};

/**
 * Create custom sequence
 * @param {Object} options - Sequence options
 * @returns {Promise<InvoiceSequence>} - Created sequence
 */
InvoiceSequence.createCustomSequence = async function(options) {
  const {
    prefix = 'INV',
    format = '{prefix}{separator}{year}{separator}{number:4}',
    separator = '-',
    resetFrequency = 'yearly',
    companyId = null,
    startNumber = 1,
    allowManualOverride = true
  } = options;

  // Validate format
  const formatValidation = InvoiceSequence.validateFormat(format);
  if (!formatValidation.isValid) {
    throw new Error(formatValidation.error);
  }

  // Validate prefix length
  if (prefix.length > 16) {
    throw new Error('Prefix cannot exceed 16 characters');
  }

  return await InvoiceSequence.create({
    sequence_type: 'custom',
    prefix,
    current_number: startNumber - 1, // Will be incremented on first use
    format,
    separator,
    reset_frequency: resetFrequency,
    allow_manual_override: allowManualOverride,
    is_active: true,
    company_id: companyId
  });
};

/**
 * Update sequence configuration
 * @param {number} sequenceId - Sequence ID
 * @param {Object} updates - Updates to apply
 * @returns {Promise<InvoiceSequence>} - Updated sequence
 */
InvoiceSequence.updateSequence = async function(sequenceId, updates) {
  const sequence = await InvoiceSequence.findByPk(sequenceId);

  if (!sequence) {
    throw new Error('Invoice sequence not found');
  }

  // Validate format if being updated
  if (updates.format) {
    const formatValidation = InvoiceSequence.validateFormat(updates.format);
    if (!formatValidation.isValid) {
      throw new Error(formatValidation.error);
    }
  }

  // Validate prefix length if being updated
  if (updates.prefix && updates.prefix.length > 16) {
    throw new Error('Prefix cannot exceed 16 characters');
  }

  return await sequence.update(updates);
};

/**
 * Get available format templates
 * @returns {Array} - Array of format templates
 */
InvoiceSequence.getFormatTemplates = function() {
  return [
    {
      name: 'Simple Sequential',
      format: '{prefix}{separator}{number:4}',
      example: 'INV-0001',
      description: 'Simple sequential numbering'
    },
    {
      name: 'Year + Sequential',
      format: '{prefix}{separator}{year}{separator}{number:4}',
      example: 'INV-2025-0001',
      description: 'Year followed by sequential number'
    },
    {
      name: 'Short Year + Sequential',
      format: '{prefix}{separator}{short_year}{separator}{number:4}',
      example: 'INV-25-0001',
      description: 'Short year followed by sequential number'
    },
    {
      name: 'Year + Month + Sequential',
      format: '{prefix}{separator}{year}{month}{separator}{number:3}',
      example: 'INV-202508-001',
      description: 'Year and month followed by sequential number'
    },
    {
      name: 'Date Based',
      format: '{prefix}{separator}{year}{month}{day}{separator}{number:2}',
      example: 'INV-20250819-01',
      description: 'Full date followed by sequential number'
    },
    {
      name: 'Custom Format',
      format: '{prefix}{separator}{year}{separator}{month}{separator}{number:3}',
      example: 'INV-2025-08-001',
      description: 'Custom format with separators'
    }
  ];
};

/**
 * Get active sequence for company
 * @param {number|null} companyId - Company ID
 * @returns {Promise<InvoiceSequence|null>} - Active sequence
 */
InvoiceSequence.getActiveSequence = async function(companyId = null) {
  return await InvoiceSequence.findOne({
    where: {
      company_id: companyId,
      is_active: true
    }
  });
};

/**
 * Preview next invoice number without incrementing
 * @param {number|null} companyId - Company ID
 * @returns {Promise<string>} - Preview of next invoice number
 */
InvoiceSequence.previewNextNumber = async function(companyId = null) {
  const sequence = await InvoiceSequence.getActiveSequence(companyId);
  
  if (!sequence) {
    throw new Error('No active invoice sequence found');
  }

  const nextNumber = sequence.current_number + 1;
  return InvoiceSequence.formatInvoiceNumber(
    sequence.format,
    sequence.prefix,
    nextNumber
  );
};

// Define associations
InvoiceSequence.associate = (models) => {
  if (models.Company) {
    InvoiceSequence.belongsTo(models.Company, {
      foreignKey: 'company_id',
      as: 'company'
    });
  }
};

/**
 * Validate and repair invoice sequence integrity
 * @param {number|null} companyId - Company ID
 * @returns {Promise<Object>} - Validation result
 */
InvoiceSequence.validateAndRepairSequence = async function(companyId = null) {
    const transaction = await sequelize.transaction();

    try {
      const sequence = await InvoiceSequence.findOne({
        where: {
          company_id: companyId,
          is_active: true
        },
        transaction,
        lock: sequelize.Transaction.LOCK.UPDATE
      });

      if (!sequence) {
        await transaction.rollback();
        return {
          valid: false,
          error: 'No active sequence found',
          repaired: false
        };
      }

      // Get the highest invoice number for this sequence
      const Invoice = require('./Invoice');
      const latestInvoice = await Invoice.findOne({
        where: {
          invoice_number: {
            [require('sequelize').Op.like]: `${sequence.prefix}%`
          }
        },
        order: [['created_at', 'DESC']],
        transaction
      });

      let expectedCurrentNumber = 0;
      let repaired = false;

      if (latestInvoice) {
        // Extract number from invoice number
        const numberMatch = latestInvoice.invoice_number.match(/(\d+)$/);
        if (numberMatch) {
          expectedCurrentNumber = parseInt(numberMatch[1]);
        }
      }

      // Check if sequence is out of sync
      if (sequence.current_number !== expectedCurrentNumber) {
        logger.warn(`Invoice sequence out of sync. Expected: ${expectedCurrentNumber}, Current: ${sequence.current_number}`);

        await sequence.update({
          current_number: expectedCurrentNumber
        }, { transaction });

        repaired = true;
      }

      await transaction.commit();

      return {
        valid: true,
        current_number: expectedCurrentNumber,
        was_out_of_sync: repaired,
        repaired: repaired
      };

    } catch (error) {
      await transaction.rollback();
      return {
        valid: false,
        error: error.message,
        repaired: false
      };
    }
  }

/**
 * Get sequence statistics and health check
 * @param {number|null} companyId - Company ID
 * @returns {Promise<Object>} - Sequence statistics
 */
InvoiceSequence.getSequenceHealth = async function(companyId = null) {
    try {
      const sequence = await InvoiceSequence.findOne({
        where: {
          company_id: companyId,
          is_active: true
        }
      });

      if (!sequence) {
        return {
          healthy: false,
          error: 'No active sequence found'
        };
      }

      // Count invoices using this sequence
      const Invoice = require('./Invoice');
      const invoiceCount = await Invoice.count({
        where: {
          invoice_number: {
            [require('sequelize').Op.like]: `${sequence.prefix}%`
          }
        }
      });

      // Check for gaps in sequence
      const invoices = await Invoice.findAll({
        where: {
          invoice_number: {
            [require('sequelize').Op.like]: `${sequence.prefix}%`
          }
        },
        order: [['created_at', 'ASC']],
        attributes: ['invoice_number', 'created_at']
      });

      const gaps = [];
      let expectedNumber = 1;

      invoices.forEach(invoice => {
        const numberMatch = invoice.invoice_number.match(/(\d+)$/);
        if (numberMatch) {
          const actualNumber = parseInt(numberMatch[1]);
          if (actualNumber !== expectedNumber) {
            gaps.push({
              expected: expectedNumber,
              actual: actualNumber,
              gap_size: actualNumber - expectedNumber
            });
          }
          expectedNumber = actualNumber + 1;
        }
      });

      return {
        healthy: gaps.length === 0,
        sequence_info: {
          prefix: sequence.prefix,
          current_number: sequence.current_number,
          format: sequence.format,
          reset_frequency: sequence.reset_frequency
        },
        statistics: {
          total_invoices: invoiceCount,
          gaps_found: gaps.length,
          gaps: gaps.slice(0, 10) // Limit to first 10 gaps
        }
      };

    } catch (error) {
      return {
        healthy: false,
        error: error.message
      };
    }
  }

module.exports = InvoiceSequence;
