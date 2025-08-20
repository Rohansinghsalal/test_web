/**
 * Sales Discounts Routes - Test/Mock Implementation
 */
const express = require('express');
const router = express.Router();

// Get all sales discounts
router.get('/', (req, res) => {
  res.json({
    success: true,
    data: [
      {
        id: 1,
        name: 'Summer Sale',
        discount_percentage: 20,
        start_date: '2024-06-01',
        end_date: '2024-08-31',
        status: 'active',
        applicable_products: ['all'],
        minimum_order_value: 500
      },
      {
        id: 2,
        name: 'Clearance Sale',
        discount_percentage: 50,
        start_date: '2024-01-01',
        end_date: '2024-12-31',
        status: 'active',
        applicable_products: ['electronics', 'clothing'],
        minimum_order_value: 1000
      },
      {
        id: 3,
        name: 'New Customer Discount',
        discount_percentage: 15,
        start_date: '2024-01-01',
        end_date: '2024-12-31',
        status: 'active',
        applicable_products: ['all'],
        minimum_order_value: 0
      }
    ]
  });
});

// Get active discounts
router.get('/active', (req, res) => {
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
        id: 3,
        name: 'New Customer Discount',
        discount_percentage: 15,
        start_date: '2024-01-01',
        end_date: '2024-12-31',
        status: 'active'
      }
    ]
  });
});

// Get discount by ID
router.get('/:id', (req, res) => {
  const { id } = req.params;
  
  const discounts = [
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
  ];
  
  const discount = discounts.find(d => d.id === parseInt(id));
  
  if (!discount) {
    return res.status(404).json({
      success: false,
      message: 'Discount not found'
    });
  }
  
  res.json({
    success: true,
    data: discount
  });
});

module.exports = router;
