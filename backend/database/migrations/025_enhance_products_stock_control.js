/**
 * Migration: Enhance Products for Stock Control and Soft Delete
 * Adds stock management fields and soft delete functionality
 */

module.exports = {
  up: async (queryInterface, Sequelize) => {
    try {
      console.log('🔄 Enhancing products table for stock control...');

      // Add stock control fields
      await queryInterface.addColumn('products', 'is_stock_managed', {
        type: Sequelize.BOOLEAN,
        allowNull: false,
        defaultValue: true,
        comment: 'Whether stock is managed for this product'
      });

      await queryInterface.addColumn('products', 'low_stock_threshold', {
        type: Sequelize.INTEGER,
        allowNull: false,
        defaultValue: 5,
        comment: 'Minimum stock level before low stock alert'
      });

      await queryInterface.addColumn('products', 'is_out_of_stock', {
        type: Sequelize.BOOLEAN,
        allowNull: false,
        defaultValue: false,
        comment: 'Whether product is currently out of stock'
      });

      await queryInterface.addColumn('products', 'stock_status', {
        type: Sequelize.ENUM('in_stock', 'low_stock', 'out_of_stock', 'discontinued'),
        allowNull: false,
        defaultValue: 'in_stock',
        comment: 'Current stock status of the product'
      });

      // Add soft delete functionality
      await queryInterface.addColumn('products', 'deleted_at', {
        type: Sequelize.DATE,
        allowNull: true,
        comment: 'Soft delete timestamp'
      });

      await queryInterface.addColumn('products', 'is_deleted', {
        type: Sequelize.BOOLEAN,
        allowNull: false,
        defaultValue: false,
        comment: 'Soft delete flag'
      });

      // Add visibility controls
      await queryInterface.addColumn('products', 'is_visible_on_website', {
        type: Sequelize.BOOLEAN,
        allowNull: false,
        defaultValue: true,
        comment: 'Whether product is visible on website'
      });

      await queryInterface.addColumn('products', 'is_visible_in_pos', {
        type: Sequelize.BOOLEAN,
        allowNull: false,
        defaultValue: true,
        comment: 'Whether product is visible in POS system'
      });

      // Add product management fields
      await queryInterface.addColumn('products', 'last_stock_update', {
        type: Sequelize.DATE,
        allowNull: true,
        comment: 'Last time stock was updated'
      });

      await queryInterface.addColumn('products', 'stock_update_reason', {
        type: Sequelize.STRING(255),
        allowNull: true,
        comment: 'Reason for last stock update'
      });

      await queryInterface.addColumn('products', 'minimum_order_quantity', {
        type: Sequelize.INTEGER,
        allowNull: false,
        defaultValue: 1,
        comment: 'Minimum quantity that can be ordered'
      });

      await queryInterface.addColumn('products', 'maximum_order_quantity', {
        type: Sequelize.INTEGER,
        allowNull: true,
        comment: 'Maximum quantity that can be ordered (null = no limit)'
      });

      console.log('✅ Successfully added stock control fields to products');

      // Create stock_movements table for tracking stock changes
      await queryInterface.createTable('stock_movements', {
        id: {
          type: Sequelize.INTEGER,
          primaryKey: true,
          autoIncrement: true
        },
        product_id: {
          type: Sequelize.INTEGER,
          allowNull: false,
          references: {
            model: 'products',
            key: 'id'
          },
          comment: 'Product this movement relates to'
        },
        movement_type: {
          type: Sequelize.ENUM('sale', 'purchase', 'adjustment', 'return', 'damage', 'transfer'),
          allowNull: false,
          comment: 'Type of stock movement'
        },
        quantity_change: {
          type: Sequelize.INTEGER,
          allowNull: false,
          comment: 'Quantity change (positive for increase, negative for decrease)'
        },
        previous_quantity: {
          type: Sequelize.INTEGER,
          allowNull: false,
          comment: 'Stock quantity before this movement'
        },
        new_quantity: {
          type: Sequelize.INTEGER,
          allowNull: false,
          comment: 'Stock quantity after this movement'
        },
        reference_type: {
          type: Sequelize.ENUM('pos_transaction', 'order', 'manual', 'system'),
          allowNull: false,
          comment: 'Type of reference that caused this movement'
        },
        reference_id: {
          type: Sequelize.INTEGER,
          allowNull: true,
          comment: 'ID of the reference record'
        },
        reason: {
          type: Sequelize.STRING(255),
          allowNull: true,
          comment: 'Reason for stock movement'
        },
        notes: {
          type: Sequelize.TEXT,
          allowNull: true,
          comment: 'Additional notes about the movement'
        },
        created_by: {
          type: Sequelize.INTEGER,
          allowNull: true,
          references: {
            model: 'admins',
            key: 'id'
          },
          comment: 'Admin who created this movement'
        },
        company_id: {
          type: Sequelize.INTEGER,
          allowNull: true,
          references: {
            model: 'companies',
            key: 'id'
          },
          comment: 'Company this movement belongs to'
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

      console.log('✅ Successfully created stock_movements table');

      // Add indexes for better performance
      await queryInterface.addIndex('products', ['stock_status'], {
        name: 'idx_products_stock_status'
      });

      await queryInterface.addIndex('products', ['is_deleted'], {
        name: 'idx_products_is_deleted'
      });

      await queryInterface.addIndex('products', ['is_visible_on_website'], {
        name: 'idx_products_visible_website'
      });

      await queryInterface.addIndex('products', ['is_visible_in_pos'], {
        name: 'idx_products_visible_pos'
      });

      await queryInterface.addIndex('products', ['stock_quantity'], {
        name: 'idx_products_stock_quantity'
      });

      await queryInterface.addIndex('stock_movements', ['product_id'], {
        name: 'idx_stock_movements_product'
      });

      await queryInterface.addIndex('stock_movements', ['movement_type'], {
        name: 'idx_stock_movements_type'
      });

      await queryInterface.addIndex('stock_movements', ['reference_type', 'reference_id'], {
        name: 'idx_stock_movements_reference'
      });

      console.log('✅ Migration completed successfully');

    } catch (error) {
      console.error('❌ Migration failed:', error);
      throw error;
    }
  },

  down: async (queryInterface, Sequelize) => {
    try {
      console.log('🔄 Reverting products stock control migration...');

      // Remove indexes
      await queryInterface.removeIndex('products', 'idx_products_stock_status');
      await queryInterface.removeIndex('products', 'idx_products_is_deleted');
      await queryInterface.removeIndex('products', 'idx_products_visible_website');
      await queryInterface.removeIndex('products', 'idx_products_visible_pos');
      await queryInterface.removeIndex('products', 'idx_products_stock_quantity');
      await queryInterface.removeIndex('stock_movements', 'idx_stock_movements_product');
      await queryInterface.removeIndex('stock_movements', 'idx_stock_movements_type');
      await queryInterface.removeIndex('stock_movements', 'idx_stock_movements_reference');

      // Drop stock_movements table
      await queryInterface.dropTable('stock_movements');

      // Remove columns from products
      await queryInterface.removeColumn('products', 'is_stock_managed');
      await queryInterface.removeColumn('products', 'low_stock_threshold');
      await queryInterface.removeColumn('products', 'is_out_of_stock');
      await queryInterface.removeColumn('products', 'stock_status');
      await queryInterface.removeColumn('products', 'deleted_at');
      await queryInterface.removeColumn('products', 'is_deleted');
      await queryInterface.removeColumn('products', 'is_visible_on_website');
      await queryInterface.removeColumn('products', 'is_visible_in_pos');
      await queryInterface.removeColumn('products', 'last_stock_update');
      await queryInterface.removeColumn('products', 'stock_update_reason');
      await queryInterface.removeColumn('products', 'minimum_order_quantity');
      await queryInterface.removeColumn('products', 'maximum_order_quantity');

      console.log('✅ Migration rollback completed successfully');

    } catch (error) {
      console.error('❌ Migration rollback failed:', error);
      throw error;
    }
  }
};
