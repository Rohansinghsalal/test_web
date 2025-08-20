const express = require('express');
const router = express.Router();

// Mock hierarchy data
const mockHierarchy = {
  categories: [
    {
      id: 1,
      name: "Handloom",
      subcategories: [
        {
          id: 1,
          name: "Bedsheets",
          product_types: [
            { id: 1, name: "Cotton Bedsheets" },
            { id: 2, name: "Silk Bedsheets" }
          ]
        }
      ]
    },
    {
      id: 2,
      name: "Handicraft",
      subcategories: [
        {
          id: 2,
          name: "Decor",
          product_types: [
            { id: 3, name: "Wall Art" },
            { id: 4, name: "Vases" }
          ]
        }
      ]
    }
  ]
};

// Mock categories data
const mockCategories = mockHierarchy.categories.map(cat => ({
  id: cat.id,
  name: cat.name,
  description: `${cat.name} collection`,
  status: 'active'
}));

// GET /api/v1/products/brands/:brand/hierarchy
router.get('/products/brands/:brand/hierarchy', (req, res) => {
  res.json({
    success: true,
    data: mockHierarchy
  });
});

// GET /api/v1/products/brands/:brand/categories
router.get('/products/brands/:brand/categories', (req, res) => {
  res.json({
    success: true,
    data: mockCategories
  });
});

module.exports = router;
