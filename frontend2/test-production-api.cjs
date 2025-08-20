/**
 * Production API Integration Test Script
 * Tests all API endpoints through the production proxy server
 */

const axios = require('axios');

const FRONTEND_URL = 'http://localhost:3000';
const API_BASE = `${FRONTEND_URL}/api/v1`;

// Test results tracking
const testResults = {
  passed: 0,
  failed: 0,
  tests: []
};

// Helper function to run a test
async function runTest(testName, testFunction) {
  try {
    console.log(`\n🧪 Testing: ${testName}`);
    await testFunction();
    console.log(`✅ PASSED: ${testName}`);
    testResults.passed++;
    testResults.tests.push({ name: testName, status: 'PASSED' });
  } catch (error) {
    console.log(`❌ FAILED: ${testName}`);
    console.log(`   Error: ${error.message}`);
    testResults.failed++;
    testResults.tests.push({ name: testName, status: 'FAILED', error: error.message });
  }
}

// Test functions
async function testProductsEndpoint() {
  const response = await axios.get(`${API_BASE}/products`);
  
  if (response.status !== 200) {
    throw new Error(`Expected status 200, got ${response.status}`);
  }
  
  if (!response.data.success) {
    throw new Error('Response success should be true');
  }
  
  if (!Array.isArray(response.data.data)) {
    throw new Error('Response data should be an array');
  }
  
  if (response.data.data.length === 0) {
    throw new Error('Products array should not be empty');
  }
  
  // Validate product structure
  const product = response.data.data[0];
  const requiredFields = ['id', 'name', 'price', 'brand', 'status'];
  for (const field of requiredFields) {
    if (!(field in product)) {
      throw new Error(`Product missing required field: ${field}`);
    }
  }
  
  console.log(`   📦 Found ${response.data.data.length} products`);
}

async function testProductsWithBrandFilter() {
  const response = await axios.get(`${API_BASE}/products?brand=indikriti`);
  
  if (response.status !== 200) {
    throw new Error(`Expected status 200, got ${response.status}`);
  }
  
  if (!response.data.success) {
    throw new Error('Response success should be true');
  }
  
  if (!Array.isArray(response.data.data)) {
    throw new Error('Response data should be an array');
  }
  
  // Verify all products have the correct brand
  const products = response.data.data;
  for (const product of products) {
    if (product.brand !== 'indikriti') {
      throw new Error(`Expected brand 'indikriti', got '${product.brand}'`);
    }
  }
  
  console.log(`   🏷️ Found ${products.length} Indikriti products`);
}

async function testProductHierarchy() {
  const response = await axios.get(`${API_BASE}/products/brands/indikriti/hierarchy`);
  
  if (response.status !== 200) {
    throw new Error(`Expected status 200, got ${response.status}`);
  }
  
  if (!response.data.success) {
    throw new Error('Response success should be true');
  }
  
  if (!response.data.data) {
    throw new Error('Response should contain hierarchy data');
  }
  
  const hierarchy = response.data.data;
  if (hierarchy.brand !== 'indikriti') {
    throw new Error(`Expected brand 'indikriti', got '${hierarchy.brand}'`);
  }
  
  if (!Array.isArray(hierarchy.categories)) {
    throw new Error('Hierarchy should contain categories array');
  }
  
  console.log(`   🌳 Found ${hierarchy.categories.length} categories in hierarchy`);
}

async function testSalesDiscounts() {
  const response = await axios.get(`${API_BASE}/sales-discounts`);
  
  if (response.status !== 200) {
    throw new Error(`Expected status 200, got ${response.status}`);
  }
  
  if (!response.data.success) {
    throw new Error('Response success should be true');
  }
  
  if (!Array.isArray(response.data.data)) {
    throw new Error('Response data should be an array');
  }
  
  // Validate discount structure
  const discounts = response.data.data;
  if (discounts.length > 0) {
    const discount = discounts[0];
    const requiredFields = ['id', 'name', 'discount_percentage', 'status'];
    for (const field of requiredFields) {
      if (!(field in discount)) {
        throw new Error(`Discount missing required field: ${field}`);
      }
    }
  }
  
  console.log(`   💰 Found ${discounts.length} sales discounts`);
}

async function testFrontendAccess() {
  const response = await axios.get(FRONTEND_URL);
  
  if (response.status !== 200) {
    throw new Error(`Expected status 200, got ${response.status}`);
  }
  
  if (!response.data.includes('<title>')) {
    throw new Error('Response should contain HTML with title tag');
  }
  
  console.log(`   🌐 Frontend accessible at ${FRONTEND_URL}`);
}

async function testProxyConfiguration() {
  // Test that API requests are properly proxied
  const directBackendUrl = 'http://localhost:5001/api/v1/products';
  const proxiedUrl = `${API_BASE}/products`;
  
  try {
    const [directResponse, proxiedResponse] = await Promise.all([
      axios.get(directBackendUrl),
      axios.get(proxiedUrl)
    ]);
    
    if (JSON.stringify(directResponse.data) !== JSON.stringify(proxiedResponse.data)) {
      throw new Error('Proxied response does not match direct backend response');
    }
    
    console.log(`   🔄 Proxy correctly forwarding requests to backend`);
  } catch (error) {
    if (error.code === 'ECONNREFUSED') {
      throw new Error('Backend server not accessible - ensure it\'s running on port 5001');
    }
    throw error;
  }
}

// Main test runner
async function runAllTests() {
  console.log('🚀 Starting Production API Integration Tests...\n');
  console.log('=' .repeat(60));
  console.log(`Frontend URL: ${FRONTEND_URL}`);
  console.log(`API Base URL: ${API_BASE}`);
  console.log('=' .repeat(60));

  await runTest('Frontend Access', testFrontendAccess);
  await runTest('Products Endpoint', testProductsEndpoint);
  await runTest('Products with Brand Filter', testProductsWithBrandFilter);
  await runTest('Product Hierarchy', testProductHierarchy);
  await runTest('Sales Discounts', testSalesDiscounts);
  await runTest('Proxy Configuration', testProxyConfiguration);

  // Print summary
  console.log('\n' + '=' .repeat(60));
  console.log('📊 PRODUCTION API TEST SUMMARY');
  console.log('=' .repeat(60));
  console.log(`✅ Passed: ${testResults.passed}`);
  console.log(`❌ Failed: ${testResults.failed}`);
  console.log(`📈 Success Rate: ${((testResults.passed / (testResults.passed + testResults.failed)) * 100).toFixed(1)}%`);

  if (testResults.failed > 0) {
    console.log('\n❌ FAILED TESTS:');
    testResults.tests
      .filter(test => test.status === 'FAILED')
      .forEach(test => {
        console.log(`   - ${test.name}: ${test.error}`);
      });
  }

  console.log('\n🎉 Production API Integration Testing Complete!');
  
  if (testResults.failed === 0) {
    console.log('🎯 ALL TESTS PASSED - Production build is working correctly!');
    console.log('\n✅ VERIFIED FUNCTIONALITY:');
    console.log('   🌐 Frontend serving static files correctly');
    console.log('   🔄 API proxy forwarding requests to backend');
    console.log('   📦 Products endpoint returning data');
    console.log('   🏷️ Brand filtering working correctly');
    console.log('   🌳 Product hierarchy endpoint functional');
    console.log('   💰 Sales discounts endpoint operational');
    console.log('\n🚀 Ready for production deployment!');
    process.exit(0);
  } else {
    console.log('⚠️  Some tests failed - Please review and fix issues');
    process.exit(1);
  }
}

// Run tests if this file is executed directly
if (require.main === module) {
  runAllTests().catch(error => {
    console.error('❌ Test runner failed:', error);
    process.exit(1);
  });
}

module.exports = {
  runAllTests,
  testResults
};
