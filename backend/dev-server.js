const express = require('express');
const cors = require('cors');
const app = express();

app.use(cors());
app.use(express.json());

// Mock data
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

// Routes
app.get('/api/v1/products/brands/:brand/hierarchy', (req, res) => {
  res.json({
    success: true,
    data: mockData.hierarchy
  });
});

app.get('/api/v1/products/brands/:brand/categories', (req, res) => {
  res.json({
    success: true,
    data: mockData.categories
  });
});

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

// Start server
const PORT = 3000;
app.listen(PORT, () => {
  console.log(`Development server running on port ${PORT}`);
});
