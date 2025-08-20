/**
 * Invoice Sequence Controller
 * Manages customizable invoice numbering sequences for business owners
 */

const { InvoiceSequence, Invoice } = require('../../models');
const logger = require('../../utils/logger');

class InvoiceSequenceController {
  /**
   * Get all invoice sequences for a company
   */
  static async getSequences(req, res) {
    try {
      const companyId = req.user?.companyId || null;
      
      const sequences = await InvoiceSequence.findAll({
        where: { company_id: companyId },
        order: [['is_active', 'DESC'], ['created_at', 'DESC']]
      });

      res.json({
        success: true,
        data: sequences
      });

    } catch (error) {
      logger.error('Error fetching invoice sequences:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to fetch invoice sequences',
        error: error.message
      });
    }
  }

  /**
   * Get active invoice sequence
   */
  static async getActiveSequence(req, res) {
    try {
      const companyId = req.user?.companyId || null;
      
      const sequence = await InvoiceSequence.getActiveSequence(companyId);

      if (!sequence) {
        return res.status(404).json({
          success: false,
          message: 'No active invoice sequence found'
        });
      }

      res.json({
        success: true,
        data: sequence
      });

    } catch (error) {
      logger.error('Error fetching active sequence:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to fetch active sequence',
        error: error.message
      });
    }
  }

  /**
   * Create new invoice sequence
   */
  static async createSequence(req, res) {
    try {
      const {
        prefix,
        format,
        separator = '-',
        reset_frequency = 'yearly',
        allow_manual_override = true,
        start_number = 1
      } = req.body;

      const companyId = req.user?.companyId || null;

      // Validate required fields
      if (!prefix || !format) {
        return res.status(400).json({
          success: false,
          message: 'Prefix and format are required'
        });
      }

      const sequence = await InvoiceSequence.createCustomSequence({
        prefix,
        format,
        separator,
        resetFrequency: reset_frequency,
        allowManualOverride: allow_manual_override,
        startNumber: start_number,
        companyId
      });

      res.status(201).json({
        success: true,
        message: 'Invoice sequence created successfully',
        data: sequence
      });

    } catch (error) {
      logger.error('Error creating invoice sequence:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to create invoice sequence',
        error: error.message
      });
    }
  }

  /**
   * Update invoice sequence
   */
  static async updateSequence(req, res) {
    try {
      const { sequenceId } = req.params;
      const updates = req.body;

      const sequence = await InvoiceSequence.updateSequence(sequenceId, updates);

      res.json({
        success: true,
        message: 'Invoice sequence updated successfully',
        data: sequence
      });

    } catch (error) {
      logger.error('Error updating invoice sequence:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to update invoice sequence',
        error: error.message
      });
    }
  }

  /**
   * Set active sequence
   */
  static async setActiveSequence(req, res) {
    try {
      const { sequenceId } = req.params;
      const companyId = req.user?.companyId || null;

      // Deactivate all sequences for this company
      await InvoiceSequence.update(
        { is_active: false },
        { where: { company_id: companyId } }
      );

      // Activate the selected sequence
      const sequence = await InvoiceSequence.findByPk(sequenceId);
      if (!sequence) {
        return res.status(404).json({
          success: false,
          message: 'Invoice sequence not found'
        });
      }

      await sequence.update({ is_active: true });

      res.json({
        success: true,
        message: 'Active sequence updated successfully',
        data: sequence
      });

    } catch (error) {
      logger.error('Error setting active sequence:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to set active sequence',
        error: error.message
      });
    }
  }

  /**
   * Preview invoice number
   */
  static async previewInvoiceNumber(req, res) {
    try {
      const { format, prefix, separator = '-', current_number = 0 } = req.body;

      if (!format || !prefix) {
        return res.status(400).json({
          success: false,
          message: 'Format and prefix are required'
        });
      }

      const previewNumber = InvoiceSequence.formatInvoiceNumber(
        format,
        prefix,
        current_number + 1,
        separator
      );

      res.json({
        success: true,
        data: {
          preview: previewNumber,
          next_number: current_number + 1
        }
      });

    } catch (error) {
      logger.error('Error previewing invoice number:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to preview invoice number',
        error: error.message
      });
    }
  }

  /**
   * Get format templates
   */
  static async getFormatTemplates(req, res) {
    try {
      const templates = InvoiceSequence.getFormatTemplates();

      res.json({
        success: true,
        data: templates
      });

    } catch (error) {
      logger.error('Error fetching format templates:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to fetch format templates',
        error: error.message
      });
    }
  }

  /**
   * Validate format
   */
  static async validateFormat(req, res) {
    try {
      const { format } = req.body;

      if (!format) {
        return res.status(400).json({
          success: false,
          message: 'Format is required'
        });
      }

      const validation = InvoiceSequence.validateFormat(format);

      res.json({
        success: true,
        data: validation
      });

    } catch (error) {
      logger.error('Error validating format:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to validate format',
        error: error.message
      });
    }
  }

  /**
   * Reset sequence number
   */
  static async resetSequence(req, res) {
    try {
      const { sequenceId } = req.params;
      const { reset_to = 0 } = req.body;

      const sequence = await InvoiceSequence.findByPk(sequenceId);
      if (!sequence) {
        return res.status(404).json({
          success: false,
          message: 'Invoice sequence not found'
        });
      }

      await sequence.update({
        current_number: reset_to,
        last_reset_date: new Date()
      });

      res.json({
        success: true,
        message: 'Sequence reset successfully',
        data: sequence
      });

    } catch (error) {
      logger.error('Error resetting sequence:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to reset sequence',
        error: error.message
      });
    }
  }

  /**
   * Generate manual invoice number
   */
  static async generateManualNumber(req, res) {
    try {
      const { manual_number } = req.body;
      const companyId = req.user?.companyId || null;

      if (!manual_number) {
        return res.status(400).json({
          success: false,
          message: 'Manual number is required'
        });
      }

      const invoiceNumber = await InvoiceSequence.generateNextNumber(companyId, manual_number);

      res.json({
        success: true,
        message: 'Manual invoice number generated successfully',
        data: {
          invoice_number: invoiceNumber
        }
      });

    } catch (error) {
      logger.error('Error generating manual number:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to generate manual number',
        error: error.message
      });
    }
  }

  /**
   * Validate and repair sequence integrity
   */
  static async validateSequence(req, res) {
    try {
      const companyId = req.user?.companyId || null;

      const result = await InvoiceSequence.validateAndRepairSequence(companyId);

      res.json({
        success: true,
        message: result.repaired ? 'Sequence validated and repaired' : 'Sequence is valid',
        data: result
      });

    } catch (error) {
      logger.error('Error validating sequence:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to validate sequence',
        error: error.message
      });
    }
  }

  /**
   * Get sequence health status
   */
  static async getSequenceHealth(req, res) {
    try {
      const companyId = req.user?.companyId || null;

      const health = await InvoiceSequence.getSequenceHealth(companyId);

      res.json({
        success: true,
        data: health
      });

    } catch (error) {
      logger.error('Error getting sequence health:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to get sequence health',
        error: error.message
      });
    }
  }
}

module.exports = InvoiceSequenceController;
