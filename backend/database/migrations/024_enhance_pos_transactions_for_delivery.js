/**
 * Migration: Enhance POS Transactions for Delivery and Invoice Features
 * Adds delivery-related fields and enhances invoice generation capabilities
 */

module.exports = {
  up: async (queryInterface, Sequelize) => {
    try {
      console.log('🔄 Adding delivery and invoice enhancement fields to pos_transactions...');

      // Add delivery-related columns to pos_transactions table
      await queryInterface.addColumn('pos_transactions', 'is_home_delivery', {
        type: Sequelize.BOOLEAN,
        allowNull: false,
        defaultValue: false,
        comment: 'Whether this transaction includes home delivery'
      });

      await queryInterface.addColumn('pos_transactions', 'delivery_date', {
        type: Sequelize.DATE,
        allowNull: true,
        comment: 'Scheduled delivery date'
      });

      await queryInterface.addColumn('pos_transactions', 'delivery_time', {
        type: Sequelize.STRING(50),
        allowNull: true,
        comment: 'Scheduled delivery time slot'
      });

      await queryInterface.addColumn('pos_transactions', 'delivery_address', {
        type: Sequelize.TEXT,
        allowNull: true,
        comment: 'Delivery address for home delivery'
      });

      await queryInterface.addColumn('pos_transactions', 'delivery_charge', {
        type: Sequelize.DECIMAL(10, 2),
        allowNull: false,
        defaultValue: 0.00,
        comment: 'Delivery charge amount'
      });

      await queryInterface.addColumn('pos_transactions', 'delivery_status', {
        type: Sequelize.ENUM('pending', 'scheduled', 'in_transit', 'delivered', 'failed', 'cancelled'),
        allowNull: true,
        comment: 'Delivery status for home delivery orders'
      });

      await queryInterface.addColumn('pos_transactions', 'delivery_notes', {
        type: Sequelize.TEXT,
        allowNull: true,
        comment: 'Special delivery instructions'
      });

      // Add invoice auto-generation flag
      await queryInterface.addColumn('pos_transactions', 'auto_generate_invoice', {
        type: Sequelize.BOOLEAN,
        allowNull: false,
        defaultValue: true,
        comment: 'Whether to automatically generate invoice for this transaction'
      });

      console.log('✅ Successfully added delivery and invoice fields to pos_transactions');

      // Create invoice_sequences table for managing invoice numbering
      await queryInterface.createTable('invoice_sequences', {
        id: {
          type: Sequelize.INTEGER,
          primaryKey: true,
          autoIncrement: true
        },
        sequence_type: {
          type: Sequelize.ENUM('demo', 'custom', 'auto'),
          allowNull: false,
          defaultValue: 'demo',
          comment: 'Type of invoice numbering sequence'
        },
        prefix: {
          type: Sequelize.STRING(20),
          allowNull: false,
          defaultValue: 'INV-DEMO',
          comment: 'Invoice number prefix'
        },
        current_number: {
          type: Sequelize.INTEGER,
          allowNull: false,
          defaultValue: 0,
          comment: 'Current sequence number'
        },
        format: {
          type: Sequelize.STRING(100),
          allowNull: false,
          defaultValue: '{prefix}-{number:3}',
          comment: 'Invoice number format template'
        },
        is_active: {
          type: Sequelize.BOOLEAN,
          allowNull: false,
          defaultValue: true,
          comment: 'Whether this sequence is currently active'
        },
        company_id: {
          type: Sequelize.INTEGER,
          allowNull: true,
          references: {
            model: 'companies',
            key: 'id'
          },
          comment: 'Company this sequence belongs to'
        },
        created_at: {
          type: Sequelize.DATE,
          allowNull: false,
          defaultValue: Sequelize.NOW
        },
        updated_at: {
          type: Sequelize.DATE,
          allowNull: false,
          defaultValue: Sequelize.NOW
        }
      });

      console.log('✅ Successfully created invoice_sequences table');

      // Insert default demo sequence
      await queryInterface.bulkInsert('invoice_sequences', [{
        sequence_type: 'demo',
        prefix: 'INV-DEMO',
        current_number: 0,
        format: '{prefix}-{number:3}',
        is_active: true,
        company_id: null,
        created_at: new Date(),
        updated_at: new Date()
      }]);

      console.log('✅ Successfully inserted default demo invoice sequence');

      // Add index for better performance
      await queryInterface.addIndex('pos_transactions', ['is_home_delivery'], {
        name: 'idx_pos_transactions_home_delivery'
      });

      await queryInterface.addIndex('pos_transactions', ['delivery_status'], {
        name: 'idx_pos_transactions_delivery_status'
      });

      await queryInterface.addIndex('invoice_sequences', ['sequence_type', 'is_active'], {
        name: 'idx_invoice_sequences_type_active'
      });

      console.log('✅ Migration completed successfully');

    } catch (error) {
      console.error('❌ Migration failed:', error);
      throw error;
    }
  },

  down: async (queryInterface, Sequelize) => {
    try {
      console.log('🔄 Reverting delivery and invoice enhancement migration...');

      // Remove indexes
      await queryInterface.removeIndex('pos_transactions', 'idx_pos_transactions_home_delivery');
      await queryInterface.removeIndex('pos_transactions', 'idx_pos_transactions_delivery_status');
      await queryInterface.removeIndex('invoice_sequences', 'idx_invoice_sequences_type_active');

      // Drop invoice_sequences table
      await queryInterface.dropTable('invoice_sequences');

      // Remove columns from pos_transactions
      await queryInterface.removeColumn('pos_transactions', 'is_home_delivery');
      await queryInterface.removeColumn('pos_transactions', 'delivery_date');
      await queryInterface.removeColumn('pos_transactions', 'delivery_time');
      await queryInterface.removeColumn('pos_transactions', 'delivery_address');
      await queryInterface.removeColumn('pos_transactions', 'delivery_charge');
      await queryInterface.removeColumn('pos_transactions', 'delivery_status');
      await queryInterface.removeColumn('pos_transactions', 'delivery_notes');
      await queryInterface.removeColumn('pos_transactions', 'auto_generate_invoice');

      console.log('✅ Migration rollback completed successfully');

    } catch (error) {
      console.error('❌ Migration rollback failed:', error);
      throw error;
    }
  }
};
