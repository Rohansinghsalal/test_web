/**
 * StockMovement Model
 * Tracks all stock movements for products with detailed audit trail
 */

const { DataTypes } = require('sequelize');
const { sequelize } = require('../database/connection');

const StockMovement = sequelize.define('StockMovement', {
  id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true
  },
  product_id: {
    type: DataTypes.INTEGER,
    allowNull: false,
    references: {
      model: 'products',
      key: 'id'
    },
    comment: 'Product this movement relates to'
  },
  movement_type: {
    type: DataTypes.ENUM('sale', 'purchase', 'adjustment', 'return', 'damage', 'transfer'),
    allowNull: false,
    comment: 'Type of stock movement'
  },
  quantity_change: {
    type: DataTypes.INTEGER,
    allowNull: false,
    comment: 'Quantity change (positive for increase, negative for decrease)'
  },
  previous_quantity: {
    type: DataTypes.INTEGER,
    allowNull: false,
    comment: 'Stock quantity before this movement'
  },
  new_quantity: {
    type: DataTypes.INTEGER,
    allowNull: false,
    comment: 'Stock quantity after this movement'
  },
  reference_type: {
    type: DataTypes.ENUM('pos_transaction', 'order', 'manual', 'system'),
    allowNull: false,
    comment: 'Type of reference that caused this movement'
  },
  reference_id: {
    type: DataTypes.INTEGER,
    allowNull: true,
    comment: 'ID of the reference record'
  },
  reason: {
    type: DataTypes.STRING(255),
    allowNull: true,
    comment: 'Reason for stock movement'
  },
  notes: {
    type: DataTypes.TEXT,
    allowNull: true,
    comment: 'Additional notes about the movement'
  },
  created_by: {
    type: DataTypes.INTEGER,
    allowNull: true,
    references: {
      model: 'admins',
      key: 'id'
    },
    comment: 'Admin who created this movement'
  },
  company_id: {
    type: DataTypes.INTEGER,
    allowNull: true,
    references: {
      model: 'companies',
      key: 'id'
    },
    comment: 'Company this movement belongs to'
  }
}, {
  tableName: 'stock_movements',
  timestamps: true,
  createdAt: 'created_at',
  updatedAt: 'updated_at'
});

/**
 * Create stock movement and update product stock
 * @param {Object} movementData - Movement data
 * @param {Object} options - Transaction options
 * @returns {Promise<StockMovement>} - Created movement
 */
StockMovement.createMovement = async function(movementData, options = {}) {
  const { transaction } = options;
  const Product = require('./Product');

  const dbTransaction = transaction || await sequelize.transaction();
  const shouldCommit = !transaction;

  try {
    // Get current product stock
    const product = await Product.findByPk(movementData.product_id, {
      transaction: dbTransaction,
      lock: true // Lock for update
    });

    if (!product) {
      throw new Error('Product not found');
    }

    const previousQuantity = product.stock_quantity || 0;
    const newQuantity = previousQuantity + movementData.quantity_change;

    // Validate stock doesn't go negative for sales
    if (newQuantity < 0 && movementData.movement_type === 'sale') {
      throw new Error(`Insufficient stock. Available: ${previousQuantity}, Required: ${Math.abs(movementData.quantity_change)}`);
    }

    // Create stock movement record
    const movement = await StockMovement.create({
      ...movementData,
      previous_quantity: previousQuantity,
      new_quantity: Math.max(0, newQuantity) // Ensure stock doesn't go negative
    }, { transaction: dbTransaction });

    // Update product stock
    await product.update({
      stock_quantity: Math.max(0, newQuantity),
      last_stock_update: new Date(),
      stock_update_reason: movementData.reason || `${movementData.movement_type} movement`,
      // Update stock status based on new quantity
      stock_status: StockMovement.calculateStockStatus(Math.max(0, newQuantity), product.low_stock_threshold),
      is_out_of_stock: Math.max(0, newQuantity) === 0
    }, { transaction: dbTransaction });

    if (shouldCommit) {
      await dbTransaction.commit();
    }

    return movement;

  } catch (error) {
    if (shouldCommit) {
      await dbTransaction.rollback();
    }
    throw error;
  }
};

/**
 * Calculate stock status based on quantity and threshold
 * @param {number} quantity - Current stock quantity
 * @param {number} threshold - Low stock threshold
 * @returns {string} - Stock status
 */
StockMovement.calculateStockStatus = function(quantity, threshold = 5) {
  if (quantity === 0) return 'out_of_stock';
  if (quantity <= threshold) return 'low_stock';
  return 'in_stock';
};

/**
 * Create sale movement for POS transaction
 * @param {number} productId - Product ID
 * @param {number} quantity - Quantity sold
 * @param {number} transactionId - POS transaction ID
 * @param {Object} options - Additional options
 * @returns {Promise<StockMovement>} - Created movement
 */
StockMovement.createSaleMovement = async function(productId, quantity, transactionId, options = {}) {
  return await StockMovement.createMovement({
    product_id: productId,
    movement_type: 'sale',
    quantity_change: -Math.abs(quantity), // Negative for sale
    reference_type: 'pos_transaction',
    reference_id: transactionId,
    reason: 'POS Sale',
    created_by: options.created_by,
    company_id: options.company_id
  }, options);
};

/**
 * Create return movement
 * @param {number} productId - Product ID
 * @param {number} quantity - Quantity returned
 * @param {string} referenceType - Reference type
 * @param {number} referenceId - Reference ID
 * @param {Object} options - Additional options
 * @returns {Promise<StockMovement>} - Created movement
 */
StockMovement.createReturnMovement = async function(productId, quantity, referenceType, referenceId, options = {}) {
  return await StockMovement.createMovement({
    product_id: productId,
    movement_type: 'return',
    quantity_change: Math.abs(quantity), // Positive for return
    reference_type: referenceType,
    reference_id: referenceId,
    reason: 'Product Return',
    created_by: options.created_by,
    company_id: options.company_id
  }, options);
};

/**
 * Create manual adjustment movement
 * @param {number} productId - Product ID
 * @param {number} quantityChange - Quantity change (positive or negative)
 * @param {string} reason - Reason for adjustment
 * @param {Object} options - Additional options
 * @returns {Promise<StockMovement>} - Created movement
 */
StockMovement.createAdjustmentMovement = async function(productId, quantityChange, reason, options = {}) {
  return await StockMovement.createMovement({
    product_id: productId,
    movement_type: 'adjustment',
    quantity_change: quantityChange,
    reference_type: 'manual',
    reason: reason || 'Manual Stock Adjustment',
    notes: options.notes,
    created_by: options.created_by,
    company_id: options.company_id
  }, options);
};

/**
 * Get stock movements for a product
 * @param {number} productId - Product ID
 * @param {Object} options - Query options
 * @returns {Promise<Array>} - Stock movements
 */
StockMovement.getProductMovements = async function(productId, options = {}) {
  const { limit = 50, offset = 0, movementType, dateFrom, dateTo } = options;
  
  const where = { product_id: productId };
  
  if (movementType) {
    where.movement_type = movementType;
  }
  
  if (dateFrom || dateTo) {
    where.created_at = {};
    if (dateFrom) where.created_at[require('sequelize').Op.gte] = dateFrom;
    if (dateTo) where.created_at[require('sequelize').Op.lte] = dateTo;
  }

  return await StockMovement.findAll({
    where,
    order: [['created_at', 'DESC']],
    limit,
    offset,
    include: [
      {
        model: require('./Product'),
        as: 'product',
        attributes: ['id', 'name', 'sku']
      },
      {
        model: require('./Admin'),
        as: 'creator',
        attributes: ['id', 'name', 'email'],
        required: false
      }
    ]
  });
};

// Define associations
StockMovement.associate = (models) => {
  if (models.Product) {
    StockMovement.belongsTo(models.Product, {
      foreignKey: 'product_id',
      as: 'product'
    });
  }

  if (models.Admin) {
    StockMovement.belongsTo(models.Admin, {
      foreignKey: 'created_by',
      as: 'creator'
    });
  }

  if (models.Company) {
    StockMovement.belongsTo(models.Company, {
      foreignKey: 'company_id',
      as: 'company'
    });
  }
};

module.exports = StockMovement;
