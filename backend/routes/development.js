const express = require('express');
const router = express.Router();

// Mock data for development
const mockData = {
  hierarchy: {
    categories: [
      {
        id: 1,
        name: "Handloom",
        subcategories: [
          {
            id: 1,
            name: "Bedsheets",
            product_types: [
              { 
                id: 1, 
                name: "Cotton Bedsheets",
                products: [
                  {
                    id: 1,
                    name: "Handwoven Cotton Bedsheet",
                    price: 2500,
                    discounted_price: 1875,
                    image_url: "https://images.unsplash.com/photo-1586023492125-27b2c045efd7?w=400"
                  }
                ]
              }
            ]
          }
        ]
      }
    ]
  },
  categories: [
    {
      id: 1,
      name: "Handloom",
      description: "Traditional handloom products",
      status: "active"
    }
  ]
};

// Development routes
const devRoutes = (app) => {
  // Test endpoint
  app.get('/api/v1/test-connection', (req, res) => {
    res.json({
      success: true,
      message: 'Backend connection successful',
      timestamp: new Date().toISOString()
    });
  });

  // Brands endpoint
  app.get('/api/v1/products/brands', (req, res) => {
    res.json({
      success: true,
      data: [
        { id: 'indikriti', name: 'Indikriti' }
      ]
    });
  });

  // Categories endpoint
  app.get('/api/v1/products/brands/:brand/categories', (req, res) => {
    res.json({
      success: true,
      data: mockData.categories
    });
  });

  // Hierarchy endpoint
  app.get('/api/v1/products/brands/:brand/hierarchy', (req, res) => {
    res.json({
      success: true,
      data: mockData.hierarchy
    });
  });

  // Sales and discounts endpoint
  app.get('/api/v1/sales-discounts', (req, res) => {
    res.json({
      success: true,
      data: {
        flashSales: [],
        deals: [],
        discountedProducts: []
      }
    });
  });
};

module.exports = devRoutes;
