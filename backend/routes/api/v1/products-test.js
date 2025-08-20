/**
 * Products Test Routes - Simplified version to test functionality
 */
const express = require('express');
const router = express.Router();

// Simple test route
router.get('/test', (req, res) => {
  res.json({
    success: true,
    message: 'Products test route working'
  });
});

// Main products endpoint (GET /) - Enhanced with database relationships
router.get('/', async (req, res) => {
  const { brand, category, page = 1, limit = 10 } = req.query;

  try {
    // Import models
    const Product = require('../../../models/Product');
    const ProductImage = require('../../../models/ProductImage');
    const IndikritiBrandCategory = require('../../../models/IndikritiBrandCategory');
    const IndikritiBrandSubcategory = require('../../../models/IndikritiBrandSubcategory');
    const IndikritiBrandProductType = require('../../../models/IndikritiBrandProductType');

    // Build query conditions
    const where = {
      is_deleted: false,
      status: 'active',
      is_visible_on_website: true
    };

    if (brand) {
      where.brand = brand.toLowerCase();
    }

    // Query products with relationships
    let products = await Product.findAll({
      where,
      include: [
        {
          model: ProductImage,
          as: 'images',
          required: false
        },
        {
          model: IndikritiBrandCategory,
          as: 'indikritiBrandCategory',
          required: false
        },
        {
          model: IndikritiBrandSubcategory,
          as: 'indikritiBrandSubcategory',
          required: false
        },
        {
          model: IndikritiBrandProductType,
          as: 'indikritiBrandProductType',
          required: false
        }
      ],
      limit: parseInt(limit),
      offset: (parseInt(page) - 1) * parseInt(limit),
      order: [['created_at', 'DESC']]
    });

    // If no products found in database, use fallback mock data
    if (!products || products.length === 0) {
      console.log('⚠️ No products found in database, using fallback mock data');

      // Mock products data
      products = [
    {
      id: 1,
      productId: 'IK-BS-001',
      name: 'Handloom Cotton Bedsheet',
      sku: 'HCBS-001',
      price: 1999.99,
      selling_price: 1999.99,
      mrp: 2499.99,
      stockQuantity: 25,
      stock_quantity: 25,
      batchNo: 'B2023-01',
      batch_no: 'B2023-01',
      productType: 'Handloom',
      product_type: 'Handloom',
      category: 'Bedsheet',
      subcategory: 'Cotton',
      brand: 'indikriti',
      status: 'active',
      image: '/assets/images/placeholder.jpg',
      images: ['/assets/images/placeholder.jpg'],
      description: 'Premium handloom cotton bedsheet with traditional patterns',
      created_at: '2024-01-01T00:00:00Z',
      updated_at: '2024-01-01T00:00:00Z'
    },
    {
      id: 2,
      productId: 'IK-TR-001',
      name: 'Linen Table Runner',
      sku: 'LTR-001',
      price: 799.99,
      selling_price: 799.99,
      mrp: 999.99,
      stockQuantity: 15,
      stock_quantity: 15,
      batchNo: 'B2023-02',
      batch_no: 'B2023-02',
      productType: 'Handloom',
      product_type: 'Handloom',
      category: 'Runner',
      subcategory: 'Linen',
      brand: 'indikriti',
      status: 'active',
      image: '/assets/images/placeholder.jpg',
      images: ['/assets/images/placeholder.jpg'],
      description: 'Elegant linen table runner for dining decor',
      created_at: '2024-01-02T00:00:00Z',
      updated_at: '2024-01-02T00:00:00Z'
    },
    {
      id: 3,
      productId: 'WL-ST-001',
      name: 'Traditional Silk Suit',
      sku: 'TSS-001',
      price: 3999.99,
      selling_price: 3999.99,
      mrp: 4999.99,
      stockQuantity: 8,
      stock_quantity: 8,
      batchNo: 'B2023-03',
      batch_no: 'B2023-03',
      productType: 'Handloom',
      product_type: 'Handloom',
      category: 'Suits',
      subcategory: 'Traditional',
      brand: 'winsomeLane',
      status: 'active',
      image: '/assets/images/placeholder.jpg',
      images: ['/assets/images/placeholder.jpg'],
      description: 'Luxurious traditional silk suit with intricate embroidery',
      created_at: '2024-01-03T00:00:00Z',
      updated_at: '2024-01-03T00:00:00Z'
    },
    {
      id: 4,
      productId: 'WL-SH-001',
      name: 'Formal Shirt',
      sku: 'FS-001',
      price: 1499.99,
      selling_price: 1499.99,
      mrp: 1799.99,
      stockQuantity: 30,
      stock_quantity: 30,
      batchNo: 'B2023-04',
      batch_no: 'B2023-04',
      productType: 'Readymade',
      product_type: 'Readymade',
      category: 'Shirts',
      subcategory: 'Formal',
      brand: 'winsomeLane',
      status: 'active',
      image: '/assets/images/placeholder.jpg',
      images: ['/assets/images/placeholder.jpg'],
      description: 'Professional formal shirt for business wear',
      created_at: '2024-01-04T00:00:00Z',
      updated_at: '2024-01-04T00:00:00Z'
    }
      ];

      // Filter by brand if specified (for mock data)
      if (brand) {
        products = products.filter(p => p.brand.toLowerCase() === brand.toLowerCase());
      }

      // Filter by category if specified (for mock data)
      if (category) {
        products = products.filter(p => p.category.toLowerCase().includes(category.toLowerCase()));
      }

      // Pagination for mock data
      const startIndex = (page - 1) * limit;
      const endIndex = startIndex + parseInt(limit);
      const paginatedProducts = products.slice(startIndex, endIndex);

      return res.json({
        success: true,
        data: paginatedProducts,
        pagination: {
          page: parseInt(page),
          limit: parseInt(limit),
          total: products.length,
          totalPages: Math.ceil(products.length / limit)
        }
      });
    }

    // Transform database products to consistent format
    const transformedProducts = products.map(product => ({
      id: product.id,
      productId: product.product_id,
      name: product.name,
      sku: product.sku,
      price: parseFloat(product.selling_price || product.mrp),
      selling_price: parseFloat(product.selling_price || product.mrp),
      mrp: parseFloat(product.mrp),
      stockQuantity: product.stock_quantity,
      stock_quantity: product.stock_quantity,
      batchNo: product.batch_no,
      batch_no: product.batch_no,
      productType: product.indikritiBrandProductType?.name || 'Unknown',
      product_type: product.indikritiBrandProductType?.name || 'Unknown',
      category: product.indikritiBrandCategory?.name || 'Unknown',
      subcategory: product.indikritiBrandSubcategory?.name || 'Unknown',
      brand: product.brand,
      status: product.status,
      image: product.images?.[0]?.image_path || '/assets/images/placeholder.jpg',
      images: product.images?.map(img => img.image_path) || ['/assets/images/placeholder.jpg'],
      description: product.description || 'No description available',
      created_at: product.created_at,
      updated_at: product.updated_at
    }));

    res.json({
      success: true,
      data: transformedProducts,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total: transformedProducts.length,
        totalPages: Math.ceil(transformedProducts.length / limit)
      }
    });

  } catch (error) {
    console.error('Error fetching products:', error);

    // Return fallback mock data on error
    const mockProducts = [
      {
        id: 1,
        productId: 'IK-BS-001',
        name: 'Handloom Cotton Bedsheet',
        sku: 'HCBS-001',
        price: 1999.99,
        selling_price: 1999.99,
        mrp: 2499.99,
        stockQuantity: 25,
        stock_quantity: 25,
        brand: 'indikriti',
        status: 'active',
        image: '/assets/images/placeholder.jpg',
        images: ['/assets/images/placeholder.jpg'],
        description: 'Premium handloom cotton bedsheet with traditional patterns'
      }
    ];

    res.json({
      success: true,
      data: mockProducts,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total: mockProducts.length,
        totalPages: 1
      }
    });
  }
});

// Test product creation without complex dependencies
router.post('/test-create', async (req, res) => {
  try {
    const { name, mrp, selling_price } = req.body;

    if (!name || !mrp || !selling_price) {
      return res.status(400).json({
        success: false,
        message: 'Name, MRP, and selling price are required'
      });
    }

    // Simple response without database interaction for now
    res.status(201).json({
      success: true,
      message: 'Test product creation successful',
      data: {
        id: Math.floor(Math.random() * 1000),
        name,
        mrp: parseFloat(mrp),
        selling_price: parseFloat(selling_price),
        status: 'active'
      }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Test product creation failed',
      error: error.message
    });
  }
});

// Test brands endpoint
router.get('/brands', (req, res) => {
  res.json({
    success: true,
    data: [
      { id: 'indikriti', name: 'Indikriti' },
      { id: 'winsomeLane', name: 'Winsome Lane' }
    ]
  });
});

// Real hierarchy endpoint using database relationships
router.get('/brands/:brand/hierarchy', async (req, res) => {
  const { brand } = req.params;

  if (!['indikriti', 'winsomeLane'].includes(brand)) {
    return res.status(400).json({
      success: false,
      message: 'Invalid brand'
    });
  }

  try {
    // Import models
    const IndikritiBrandCategory = require('../../../models/IndikritiBrandCategory');
    const IndikritiBrandSubcategory = require('../../../models/IndikritiBrandSubcategory');
    const IndikritiBrandProductType = require('../../../models/IndikritiBrandProductType');
    const WinsomeLaneBrandCategory = require('../../../models/WinsomeLaneBrandCategory');
    const WinsomeLaneBrandSubcategory = require('../../../models/WinsomeLaneBrandSubcategory');
    const WinsomeLaneBrandProductType = require('../../../models/WinsomeLaneBrandProductType');

    let categories = [];

    if (brand === 'indikriti') {
      // Get Indikriti categories with full hierarchy
      categories = await IndikritiBrandCategory.findAll({
        where: { status: 'active' },
        include: [
          {
            model: IndikritiBrandSubcategory,
            as: 'indikriti_subcategories',
            where: { status: 'active' },
            required: false,
            include: [
              {
                model: IndikritiBrandProductType,
                as: 'indikriti_productTypes',
                where: { status: 'active' },
                required: false
              }
            ]
          }
        ],
        order: [
          ['sort_order', 'ASC'],
          ['name', 'ASC'],
          [{ model: IndikritiBrandSubcategory, as: 'indikriti_subcategories' }, 'sort_order', 'ASC'],
          [{ model: IndikritiBrandSubcategory, as: 'indikriti_subcategories' }, 'name', 'ASC'],
          [{ model: IndikritiBrandSubcategory, as: 'indikriti_subcategories' }, { model: IndikritiBrandProductType, as: 'indikriti_productTypes' }, 'sort_order', 'ASC'],
          [{ model: IndikritiBrandSubcategory, as: 'indikriti_subcategories' }, { model: IndikritiBrandProductType, as: 'indikriti_productTypes' }, 'name', 'ASC']
        ]
      });
    } else if (brand === 'winsomeLane') {
      // Get WinsomeLane categories with full hierarchy
      categories = await WinsomeLaneBrandCategory.findAll({
        where: { status: 'active' },
        include: [
          {
            model: WinsomeLaneBrandSubcategory,
            as: 'winsomelane_subcategories',
            where: { status: 'active' },
            required: false,
            include: [
              {
                model: WinsomeLaneBrandProductType,
                as: 'winsomelane_productTypes',
                where: { status: 'active' },
                required: false
              }
            ]
          }
        ],
        order: [
          ['sort_order', 'ASC'],
          ['name', 'ASC']
        ]
      });
    }

    // If no categories found in database, return fallback data
    if (!categories || categories.length === 0) {
      console.log(`⚠️ No categories found in database for brand: ${brand}, using fallback data`);

      categories = [
        {
          id: 1,
          name: 'Handloom',
          indikriti_subcategories: [
            {
              id: 1,
              name: 'Bedsheets',
              indikriti_productTypes: [
                { id: 1, name: 'Cotton' },
                { id: 2, name: 'Silk' }
              ]
            },
            {
              id: 2,
              name: 'Table Runners',
              indikriti_productTypes: [
                { id: 3, name: 'Linen' },
                { id: 4, name: 'Cotton' }
              ]
            }
          ]
        },
        {
          id: 2,
          name: 'Handicraft',
          indikriti_subcategories: [
            {
              id: 3,
              name: 'Pottery',
              indikriti_productTypes: [
                { id: 5, name: 'Decorative' },
                { id: 6, name: 'Functional' }
              ]
            }
          ]
        }
      ];
    }

    res.json({
      success: true,
      data: {
        brand: brand,
        categories: categories
      }
    });

  } catch (error) {
    console.error('Error fetching hierarchy:', error);

    // Return fallback data on error
    res.json({
      success: true,
      data: {
        brand: brand,
        categories: [
          {
            id: 1,
            name: 'Handloom',
            indikriti_subcategories: [
              {
                id: 1,
                name: 'Bedsheets',
                indikriti_productTypes: [
                  { id: 1, name: 'Cotton' },
                  { id: 2, name: 'Silk' }
                ]
              }
            ]
          }
        ]
      }
    });
  }
});

// Sales discounts endpoint (for compatibility)
router.get('/sales-discounts', (req, res) => {
  res.json({
    success: true,
    data: [
      {
        id: 1,
        name: 'Summer Sale',
        discount_percentage: 20,
        start_date: '2024-06-01',
        end_date: '2024-08-31',
        status: 'active'
      },
      {
        id: 2,
        name: 'Clearance Sale',
        discount_percentage: 50,
        start_date: '2024-01-01',
        end_date: '2024-12-31',
        status: 'active'
      }
    ]
  });
});

module.exports = router;
