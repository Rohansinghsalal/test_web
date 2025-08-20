/**
 * Migration: Enhance Invoice Sequences for Customization
 * Adds fields for customizable invoice numbering system
 */

module.exports = {
  up: async (queryInterface, Sequelize) => {
    try {
      console.log('🔄 Enhancing invoice_sequences table for customization...');

      // Check existing table structure
      const tableInfo = await queryInterface.describeTable('invoice_sequences');

      // Add new fields for enhanced customization (only if they don't exist)
      if (!tableInfo.separator) {
        await queryInterface.addColumn('invoice_sequences', 'separator', {
          type: Sequelize.STRING(5),
          allowNull: false,
          defaultValue: '-',
          comment: 'Separator character for invoice number parts'
        });
        console.log('✅ Added separator column');
      }

      if (!tableInfo.reset_frequency) {
        await queryInterface.addColumn('invoice_sequences', 'reset_frequency', {
          type: Sequelize.ENUM('never', 'yearly', 'monthly', 'daily'),
          allowNull: false,
          defaultValue: 'yearly',
          comment: 'How often to reset the sequence number'
        });
        console.log('✅ Added reset_frequency column');
      }

      if (!tableInfo.last_reset_date) {
        await queryInterface.addColumn('invoice_sequences', 'last_reset_date', {
          type: Sequelize.DATE,
          allowNull: true,
          comment: 'Last date when sequence was reset'
        });
        console.log('✅ Added last_reset_date column');
      }

      if (!tableInfo.allow_manual_override) {
        await queryInterface.addColumn('invoice_sequences', 'allow_manual_override', {
          type: Sequelize.BOOLEAN,
          allowNull: false,
          defaultValue: true,
          comment: 'Whether manual invoice number override is allowed'
        });
        console.log('✅ Added allow_manual_override column');
      }

      if (!tableInfo.manual_override_format) {
        await queryInterface.addColumn('invoice_sequences', 'manual_override_format', {
          type: Sequelize.STRING(100),
          allowNull: true,
          comment: 'Format for manual override numbers'
        });
        console.log('✅ Added manual_override_format column');
      }

      console.log('✅ Successfully added customization fields to invoice_sequences');

      // Update sequence_type enum to include new types
      await queryInterface.changeColumn('invoice_sequences', 'sequence_type', {
        type: Sequelize.ENUM('demo', 'custom', 'auto', 'date_based', 'manual'),
        allowNull: false,
        defaultValue: 'custom',
        comment: 'Type of invoice numbering sequence'
      });

      console.log('✅ Successfully updated sequence_type enum');

      // Update prefix field to allow 16 characters
      await queryInterface.changeColumn('invoice_sequences', 'prefix', {
        type: Sequelize.STRING(16),
        allowNull: false,
        defaultValue: 'INV',
        comment: 'Invoice number prefix (max 16 characters)'
      });

      console.log('✅ Successfully updated prefix field length');

      // Update default format for existing sequences
      await queryInterface.sequelize.query(`
        UPDATE invoice_sequences
        SET format = '{prefix}{separator}{year}{separator}{number:4}',
            \`separator\` = '-',
            reset_frequency = 'yearly',
            allow_manual_override = true
        WHERE sequence_type = 'demo'
      `);

      console.log('✅ Successfully updated existing demo sequences');

      // Create a default custom sequence for companies that don't have one
      await queryInterface.bulkInsert('invoice_sequences', [{
        sequence_type: 'custom',
        prefix: 'INV',
        current_number: 0,
        format: '{prefix}{separator}{year}{separator}{number:4}',
        separator: '-',
        reset_frequency: 'yearly',
        allow_manual_override: true,
        is_active: false, // Not active by default
        company_id: null,
        created_at: new Date(),
        updated_at: new Date()
      }]);

      console.log('✅ Successfully created default custom sequence template');

      // Add indexes for better performance
      await queryInterface.addIndex('invoice_sequences', ['sequence_type'], {
        name: 'idx_invoice_sequences_type'
      });

      await queryInterface.addIndex('invoice_sequences', ['reset_frequency'], {
        name: 'idx_invoice_sequences_reset_frequency'
      });

      await queryInterface.addIndex('invoice_sequences', ['last_reset_date'], {
        name: 'idx_invoice_sequences_last_reset'
      });

      console.log('✅ Migration completed successfully');

    } catch (error) {
      console.error('❌ Migration failed:', error);
      throw error;
    }
  },

  down: async (queryInterface, Sequelize) => {
    try {
      console.log('🔄 Reverting invoice sequences customization migration...');

      // Remove indexes
      await queryInterface.removeIndex('invoice_sequences', 'idx_invoice_sequences_type');
      await queryInterface.removeIndex('invoice_sequences', 'idx_invoice_sequences_reset_frequency');
      await queryInterface.removeIndex('invoice_sequences', 'idx_invoice_sequences_last_reset');

      // Remove added columns
      await queryInterface.removeColumn('invoice_sequences', 'separator');
      await queryInterface.removeColumn('invoice_sequences', 'reset_frequency');
      await queryInterface.removeColumn('invoice_sequences', 'last_reset_date');
      await queryInterface.removeColumn('invoice_sequences', 'allow_manual_override');
      await queryInterface.removeColumn('invoice_sequences', 'manual_override_format');

      // Revert sequence_type enum
      await queryInterface.changeColumn('invoice_sequences', 'sequence_type', {
        type: Sequelize.ENUM('demo', 'custom', 'auto'),
        allowNull: false,
        defaultValue: 'demo',
        comment: 'Type of invoice numbering sequence'
      });

      // Revert prefix field length
      await queryInterface.changeColumn('invoice_sequences', 'prefix', {
        type: Sequelize.STRING(20),
        allowNull: false,
        defaultValue: 'INV-DEMO',
        comment: 'Invoice number prefix'
      });

      console.log('✅ Migration rollback completed successfully');

    } catch (error) {
      console.error('❌ Migration rollback failed:', error);
      throw error;
    }
  }
};
