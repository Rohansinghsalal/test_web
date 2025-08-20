const { DataTypes } = require('sequelize');
const { sequelize } = require('../database/connection');
// Note: Old generic models removed - using brand-specific models only

const Product = sequelize.define('Product', {
  id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true
  },
  product_id: {
    type: DataTypes.STRING(50),
    allowNull: false,
    unique: true
  },
  sku: {
    type: DataTypes.STRING(50),
    allowNull: false,
    unique: true
  },
  name: {
    type: DataTypes.STRING(255),
    allowNull: false
  },
  description: {
    type: DataTypes.TEXT,
    allowNull: true
  },
  mrp: {
    type: DataTypes.DECIMAL(10, 2),
    allowNull: false
  },
  selling_price: {
    type: DataTypes.DECIMAL(10, 2),
    allowNull: true
  },
  stock_quantity: {
    type: DataTypes.INTEGER,
    allowNull: false,
    defaultValue: 0
  },
  batch_no: {
    type: DataTypes.STRING(50),
    allowNull: true
  },
  indikriti_category_id: {
    type: DataTypes.INTEGER,
    allowNull: true,
    references: {
      model: 'indikriti_categories',
      key: 'id'
    }
  },
  winsomelane_category_id: {
    type: DataTypes.INTEGER,
    allowNull: true,
    references: {
      model: 'winsomelane_categories',
      key: 'id'
    }
  },
  indikriti_subcategory_id: {
    type: DataTypes.INTEGER,
    allowNull: true,
    references: {
      model: 'indikriti_subcategories',
      key: 'id'
    }
  },
  winsomelane_subcategory_id: {
    type: DataTypes.INTEGER,
    allowNull: true,
    references: {
      model: 'winsomelane_subcategories',
      key: 'id'
    }
  },
  indikriti_product_type_id: {
    type: DataTypes.INTEGER,
    allowNull: true,
    references: {
      model: 'indikriti_product_types',
      key: 'id'
    }
  },
  winsomelane_product_type_id: {
    type: DataTypes.INTEGER,
    allowNull: true,
    references: {
      model: 'winsomelane_product_types',
      key: 'id'
    }
  },
  brand: {
    type: DataTypes.ENUM('indikriti', 'winsomeLane'),
    allowNull: false
  },
  status: {
    type: DataTypes.ENUM('active', 'inactive', 'draft'),
    defaultValue: 'draft'
  },
  // Advanced product fields
  product_style: {
    type: DataTypes.STRING(255),
    allowNull: true
  },
  discount: {
    type: DataTypes.DECIMAL(10, 2),
    allowNull: true,
    defaultValue: 0
  },
  sale_price: {
    type: DataTypes.DECIMAL(10, 2),
    allowNull: true
  },
  special_discount: {
    type: DataTypes.DECIMAL(10, 2),
    allowNull: true,
    defaultValue: 0
  },
  final_price: {
    type: DataTypes.DECIMAL(10, 2),
    allowNull: true
  },
  referral_bonus: {
    type: DataTypes.DECIMAL(10, 2),
    allowNull: true,
    defaultValue: 0
  },
  loyalty_bonus: {
    type: DataTypes.DECIMAL(10, 2),
    allowNull: true,
    defaultValue: 0
  },
  hsn: {
    type: DataTypes.STRING(50),
    allowNull: true
  },
  gst: {
    type: DataTypes.DECIMAL(5, 2),
    allowNull: true,
    defaultValue: 0
  },
  long_description: {
    type: DataTypes.TEXT,
    allowNull: true
  },
  usp1: {
    type: DataTypes.STRING(255),
    allowNull: true
  },
  usp2: {
    type: DataTypes.STRING(255),
    allowNull: true
  },
  usp3: {
    type: DataTypes.STRING(255),
    allowNull: true
  },
  // Stock control fields
  is_stock_managed: {
    type: DataTypes.BOOLEAN,
    allowNull: false,
    defaultValue: true,
    comment: 'Whether stock is managed for this product'
  },
  low_stock_threshold: {
    type: DataTypes.INTEGER,
    allowNull: false,
    defaultValue: 5,
    comment: 'Minimum stock level before low stock alert'
  },
  is_out_of_stock: {
    type: DataTypes.BOOLEAN,
    allowNull: false,
    defaultValue: false,
    comment: 'Whether product is currently out of stock'
  },
  stock_status: {
    type: DataTypes.ENUM('in_stock', 'low_stock', 'out_of_stock', 'discontinued'),
    allowNull: false,
    defaultValue: 'in_stock',
    comment: 'Current stock status of the product'
  },
  // Soft delete functionality
  deleted_at: {
    type: DataTypes.DATE,
    allowNull: true,
    comment: 'Soft delete timestamp'
  },
  is_deleted: {
    type: DataTypes.BOOLEAN,
    allowNull: false,
    defaultValue: false,
    comment: 'Soft delete flag'
  },
  // Visibility controls
  is_visible_on_website: {
    type: DataTypes.BOOLEAN,
    allowNull: false,
    defaultValue: true,
    comment: 'Whether product is visible on website'
  },
  is_visible_in_pos: {
    type: DataTypes.BOOLEAN,
    allowNull: false,
    defaultValue: true,
    comment: 'Whether product is visible in POS system'
  },
  // Product management fields
  last_stock_update: {
    type: DataTypes.DATE,
    allowNull: true,
    comment: 'Last time stock was updated'
  },
  stock_update_reason: {
    type: DataTypes.STRING(255),
    allowNull: true,
    comment: 'Reason for last stock update'
  },
  minimum_order_quantity: {
    type: DataTypes.INTEGER,
    allowNull: false,
    defaultValue: 1,
    comment: 'Minimum quantity that can be ordered'
  },
  maximum_order_quantity: {
    type: DataTypes.INTEGER,
    allowNull: true,
    comment: 'Maximum quantity that can be ordered (null = no limit)'
  },
  created_at: {
    type: DataTypes.DATE,
    defaultValue: DataTypes.NOW
  },
  updated_at: {
    type: DataTypes.DATE,
    defaultValue: DataTypes.NOW
  }
}, {
  tableName: 'products',
  timestamps: false, // Using created_at and updated_at instead
  hooks: {
    beforeUpdate: (product) => {
      // Update stock status based on quantity
      if (product.changed('stock_quantity')) {
        const quantity = product.stock_quantity || 0;
        const threshold = product.low_stock_threshold || 5;

        if (quantity === 0) {
          product.stock_status = 'out_of_stock';
          product.is_out_of_stock = true;
        } else if (quantity <= threshold) {
          product.stock_status = 'low_stock';
          product.is_out_of_stock = false;
        } else {
          product.stock_status = 'in_stock';
          product.is_out_of_stock = false;
        }

        product.last_stock_update = new Date();
      }
    }
  }
});

// Define belongsTo associations (many-to-one)
// Note: Old ProductType association removed - using brand-specific models only

// Import brand-specific models
const IndikritiBrandCategory = require('./IndikritiBrandCategory');
const WinsomeLaneBrandCategory = require('./WinsomeLaneBrandCategory');
const IndikritiBrandSubcategory = require('./IndikritiBrandSubcategory');
const WinsomeLaneBrandSubcategory = require('./WinsomeLaneBrandSubcategory');
const IndikritiBrandProductType = require('./IndikritiBrandProductType');
const WinsomeLaneBrandProductType = require('./WinsomeLaneBrandProductType');

// Brand-specific category associations
Product.belongsTo(IndikritiBrandCategory, {
  foreignKey: 'indikriti_category_id',
  as: 'indikritiBrandCategory'
});

Product.belongsTo(WinsomeLaneBrandCategory, {
  foreignKey: 'winsomelane_category_id',
  as: 'winsomeLaneBrandCategory'
});

// Brand-specific subcategory associations
Product.belongsTo(IndikritiBrandSubcategory, {
  foreignKey: 'indikriti_subcategory_id',
  as: 'indikritiBrandSubcategory'
});

Product.belongsTo(WinsomeLaneBrandSubcategory, {
  foreignKey: 'winsomelane_subcategory_id',
  as: 'winsomeLaneBrandSubcategory'
});

// Brand-specific product type associations
Product.belongsTo(IndikritiBrandProductType, {
  foreignKey: 'indikriti_product_type_id',
  as: 'indikritiBrandProductType'
});

Product.belongsTo(WinsomeLaneBrandProductType, {
  foreignKey: 'winsomelane_product_type_id',
  as: 'winsomeLaneBrandProductType'
});

// Define hasMany associations (one-to-many) with unique aliases
// Note: Old ProductType association removed

IndikritiBrandCategory.hasMany(Product, {
  foreignKey: 'indikriti_category_id',
  as: 'indikritiBrandCategoryProducts'
});

WinsomeLaneBrandCategory.hasMany(Product, {
  foreignKey: 'winsomelane_category_id',
  as: 'winsomeLaneBrandCategoryProducts'
});

// Stock management methods
Product.prototype.isAvailable = function() {
  return !this.is_deleted &&
         this.status === 'active' &&
         this.stock_status !== 'discontinued' &&
         (this.is_stock_managed ? this.stock_quantity > 0 : true);
};

Product.prototype.isVisibleOnWebsite = function() {
  return this.isAvailable() && this.is_visible_on_website;
};

Product.prototype.isVisibleInPOS = function() {
  return this.isAvailable() && this.is_visible_in_pos;
};

Product.prototype.canOrderQuantity = function(quantity) {
  if (!this.isAvailable()) return false;

  if (quantity < this.minimum_order_quantity) return false;
  if (this.maximum_order_quantity && quantity > this.maximum_order_quantity) return false;

  if (this.is_stock_managed && this.stock_quantity < quantity) return false;

  return true;
};

Product.prototype.softDelete = function() {
  return this.update({
    is_deleted: true,
    deleted_at: new Date(),
    is_visible_on_website: false,
    is_visible_in_pos: false
  });
};

Product.prototype.restore = function() {
  return this.update({
    is_deleted: false,
    deleted_at: null
  });
};

// Static methods for querying
Product.getAvailableProducts = function(options = {}) {
  const { brand, includeOutOfStock = false, forWebsite = false, forPOS = false } = options;

  const where = {
    is_deleted: false,
    status: 'active'
  };

  if (brand) {
    where.brand = brand;
  }

  if (!includeOutOfStock) {
    where.stock_status = { [require('sequelize').Op.ne]: 'out_of_stock' };
  }

  if (forWebsite) {
    where.is_visible_on_website = true;
  }

  if (forPOS) {
    where.is_visible_in_pos = true;
  }

  return Product.findAll({ where });
};

Product.getLowStockProducts = function(companyId = null) {
  const where = {
    is_deleted: false,
    status: 'active',
    is_stock_managed: true,
    stock_status: 'low_stock'
  };

  return Product.findAll({ where });
};

Product.getOutOfStockProducts = function(companyId = null) {
  const where = {
    is_deleted: false,
    status: 'active',
    is_stock_managed: true,
    stock_status: 'out_of_stock'
  };

  return Product.findAll({ where });
};

module.exports = Product;
