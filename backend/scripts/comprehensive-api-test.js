/**
 * Comprehensive API Test Script
 * Tests all critical API endpoints and functionality
 */

const axios = require('axios');

const BASE_URL = 'http://localhost:5001/api/v1';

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
async function testInvoiceEndpoints() {
  // Test GET /invoices
  const invoicesResponse = await axios.get(`${BASE_URL}/invoices`);
  if (invoicesResponse.status !== 200) {
    throw new Error(`Expected status 200, got ${invoicesResponse.status}`);
  }
  if (!invoicesResponse.data.success) {
    throw new Error('Response success should be true');
  }

  // Test GET /invoices/stats
  const statsResponse = await axios.get(`${BASE_URL}/invoices/stats`);
  if (statsResponse.status !== 200) {
    throw new Error(`Expected status 200, got ${statsResponse.status}`);
  }
  if (!statsResponse.data.success) {
    throw new Error('Stats response success should be true');
  }
}

async function testPOSEndpoints() {
  // Test GET /pos/available-products
  const productsResponse = await axios.get(`${BASE_URL}/pos/available-products`);
  if (productsResponse.status !== 200) {
    throw new Error(`Expected status 200, got ${productsResponse.status}`);
  }
  if (!productsResponse.data.success) {
    throw new Error('Products response success should be true');
  }

  // Test POST /pos/process-transaction
  const transactionData = {
    items: [
      {
        product_id: 1,
        quantity: 1,
        unit_price: 12.00
      }
    ],
    customer_name: "Test Customer",
    payment_method: "cash",
    total_amount: 12.00
  };

  const transactionResponse = await axios.post(`${BASE_URL}/pos/process-transaction`, transactionData);
  if (transactionResponse.status !== 201) {
    throw new Error(`Expected status 201, got ${transactionResponse.status}`);
  }
  if (!transactionResponse.data.success) {
    throw new Error('Transaction response success should be true');
  }
}

async function testProductTestEndpoints() {
  // Test GET /products-test/test
  const testResponse = await axios.get(`${BASE_URL}/products-test/test`);
  if (testResponse.status !== 200) {
    throw new Error(`Expected status 200, got ${testResponse.status}`);
  }
  if (!testResponse.data.success) {
    throw new Error('Test response success should be true');
  }

  // Test POST /products-test/test-create
  const productData = {
    name: "Test Product API",
    mrp: 150,
    selling_price: 120
  };

  const createResponse = await axios.post(`${BASE_URL}/products-test/test-create`, productData);
  if (createResponse.status !== 201) {
    throw new Error(`Expected status 201, got ${createResponse.status}`);
  }
  if (!createResponse.data.success) {
    throw new Error('Create response success should be true');
  }
  if (createResponse.data.data.name !== productData.name) {
    throw new Error('Product name should match input');
  }
}

async function testEmailReportEndpoints() {
  // Test GET /email-reports/status
  const statusResponse = await axios.get(`${BASE_URL}/email-reports/status`);
  if (statusResponse.status !== 200) {
    throw new Error(`Expected status 200, got ${statusResponse.status}`);
  }
  if (!statusResponse.data.success) {
    throw new Error('Email status response success should be true');
  }

  // Test POST /email-reports/scheduler/start
  const schedulerResponse = await axios.post(`${BASE_URL}/email-reports/scheduler/start`);
  if (schedulerResponse.status !== 200) {
    throw new Error(`Expected status 200, got ${schedulerResponse.status}`);
  }
  if (!schedulerResponse.data.success) {
    throw new Error('Scheduler response success should be true');
  }
}

async function testInvoiceExportEndpoints() {
  // Test GET /invoices/export/options
  const optionsResponse = await axios.get(`${BASE_URL}/invoices/export/options`);
  if (optionsResponse.status !== 200) {
    throw new Error(`Expected status 200, got ${optionsResponse.status}`);
  }
  if (!optionsResponse.data.success) {
    throw new Error('Export options response success should be true');
  }
}

async function testInvoiceSequenceEndpoints() {
  // Test GET /invoice-sequences/health
  const healthResponse = await axios.get(`${BASE_URL}/invoice-sequences/health`);
  if (healthResponse.status !== 200) {
    throw new Error(`Expected status 200, got ${healthResponse.status}`);
  }
  if (!healthResponse.data.success) {
    throw new Error('Sequence health response success should be true');
  }
}

async function testErrorHandling() {
  // Test 404 endpoint
  try {
    await axios.get(`${BASE_URL}/non-existent-endpoint`);
    throw new Error('Should have thrown 404 error');
  } catch (error) {
    if (error.response && error.response.status === 404) {
      // Expected 404 error
      return;
    }
    throw error;
  }
}

// Main test runner
async function runAllTests() {
  console.log('🚀 Starting Comprehensive API Tests...\n');
  console.log('=' .repeat(50));

  await runTest('Invoice Endpoints', testInvoiceEndpoints);
  await runTest('POS Endpoints', testPOSEndpoints);
  await runTest('Product Test Endpoints', testProductTestEndpoints);
  await runTest('Email Report Endpoints', testEmailReportEndpoints);
  await runTest('Invoice Export Endpoints', testInvoiceExportEndpoints);
  await runTest('Invoice Sequence Endpoints', testInvoiceSequenceEndpoints);
  await runTest('Error Handling', testErrorHandling);

  // Print summary
  console.log('\n' + '=' .repeat(50));
  console.log('📊 TEST SUMMARY');
  console.log('=' .repeat(50));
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

  console.log('\n🎉 All critical API endpoints tested!');
  
  if (testResults.failed === 0) {
    console.log('🎯 ALL TESTS PASSED - System is ready for production!');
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
