#!/usr/bin/env node

/**
 * Production Deployment Test Script
 * Tests the fixes for Socket.IO and API authentication issues
 */

const axios = require('axios');
const { io } = require('socket.io-client');

// Configuration
const PRODUCTION_URL = 'https://indikriti.com';
const API_URL = `${PRODUCTION_URL}/api/v1`;
const SOCKET_URL = PRODUCTION_URL;

console.log('🚀 Testing Production Deployment Fixes');
console.log('=====================================');
console.log(`Production URL: ${PRODUCTION_URL}`);
console.log(`API URL: ${API_URL}`);
console.log(`Socket URL: ${SOCKET_URL}`);
console.log('');

// Test results tracking
const testResults = {
  apiHealthCheck: false,
  corsHeaders: false,
  socketConnection: false,
  socketTransport: null,
  apiAuthentication: false,
  overallSuccess: false
};

/**
 * Test 1: API Health Check
 */
async function testApiHealthCheck() {
  console.log('📡 Test 1: API Health Check');
  try {
    const response = await axios.get(`${API_URL}/../`, {
      timeout: 10000,
      headers: {
        'Origin': PRODUCTION_URL
      }
    });

    if (response.status === 200) {
      console.log('✅ API server is responding');
      console.log(`   Response: ${response.data.message || 'OK'}`);
      testResults.apiHealthCheck = true;
    } else {
      console.log(`❌ API server returned status: ${response.status}`);
    }
  } catch (error) {
    console.log(`❌ API health check failed: ${error.message}`);
    if (error.response) {
      console.log(`   Status: ${error.response.status}`);
      console.log(`   Headers: ${JSON.stringify(error.response.headers, null, 2)}`);
    }
  }
  console.log('');
}

/**
 * Test 2: CORS Headers Check
 */
async function testCorsHeaders() {
  console.log('🌐 Test 2: CORS Headers Check');
  try {
    const response = await axios.options(`${API_URL}/auth/login`, {
      headers: {
        'Origin': PRODUCTION_URL,
        'Access-Control-Request-Method': 'POST',
        'Access-Control-Request-Headers': 'Content-Type,Authorization'
      },
      timeout: 10000
    });

    const corsHeaders = response.headers;
    console.log('✅ CORS preflight successful');
    console.log(`   Access-Control-Allow-Origin: ${corsHeaders['access-control-allow-origin']}`);
    console.log(`   Access-Control-Allow-Methods: ${corsHeaders['access-control-allow-methods']}`);
    console.log(`   Access-Control-Allow-Headers: ${corsHeaders['access-control-allow-headers']}`);
    
    if (corsHeaders['access-control-allow-origin']) {
      testResults.corsHeaders = true;
    }
  } catch (error) {
    console.log(`❌ CORS check failed: ${error.message}`);
    if (error.response) {
      console.log(`   Status: ${error.response.status}`);
    }
  }
  console.log('');
}

/**
 * Test 3: Socket.IO Connection
 */
function testSocketConnection() {
  return new Promise((resolve) => {
    console.log('🔌 Test 3: Socket.IO Connection');
    
    const socket = io(SOCKET_URL, {
      transports: ['polling', 'websocket'],
      timeout: 20000,
      forceNew: true,
      query: {
        test: 'production-deployment'
      }
    });

    const timeout = setTimeout(() => {
      console.log('❌ Socket.IO connection timeout');
      socket.disconnect();
      resolve();
    }, 20000);

    socket.on('connect', () => {
      console.log('✅ Socket.IO connected successfully');
      console.log(`   Socket ID: ${socket.id}`);
      console.log(`   Transport: ${socket.io.engine.transport.name}`);
      
      testResults.socketConnection = true;
      testResults.socketTransport = socket.io.engine.transport.name;
      
      clearTimeout(timeout);
      socket.disconnect();
      resolve();
    });

    socket.on('connect_error', (error) => {
      console.log(`❌ Socket.IO connection error: ${error.message}`);
      console.log(`   Error type: ${error.type}`);
      console.log(`   Error description: ${error.description}`);
      
      clearTimeout(timeout);
      socket.disconnect();
      resolve();
    });

    socket.on('disconnect', (reason) => {
      console.log(`🔌 Socket.IO disconnected: ${reason}`);
    });
  });
}

/**
 * Test 4: API Authentication Test
 */
async function testApiAuthentication() {
  console.log('🔐 Test 4: API Authentication Test');
  try {
    // Try to access a protected endpoint
    const response = await axios.get(`${API_URL}/auth/me`, {
      headers: {
        'Origin': PRODUCTION_URL,
        'Authorization': 'Bearer test-token' // This should fail gracefully
      },
      timeout: 10000,
      validateStatus: function (status) {
        return status < 500; // Accept 4xx errors as valid responses
      }
    });

    if (response.status === 401) {
      console.log('✅ API authentication endpoint responding correctly (401 for invalid token)');
      testResults.apiAuthentication = true;
    } else if (response.status === 200) {
      console.log('✅ API authentication endpoint accessible');
      testResults.apiAuthentication = true;
    } else {
      console.log(`⚠️ Unexpected response status: ${response.status}`);
    }
  } catch (error) {
    if (error.response && error.response.status === 401) {
      console.log('✅ API authentication endpoint responding correctly (401 for invalid token)');
      testResults.apiAuthentication = true;
    } else {
      console.log(`❌ API authentication test failed: ${error.message}`);
      if (error.response) {
        console.log(`   Status: ${error.response.status}`);
      }
    }
  }
  console.log('');
}

/**
 * Generate Test Report
 */
function generateTestReport() {
  console.log('📊 Test Results Summary');
  console.log('======================');
  
  const tests = [
    { name: 'API Health Check', result: testResults.apiHealthCheck },
    { name: 'CORS Headers', result: testResults.corsHeaders },
    { name: 'Socket.IO Connection', result: testResults.socketConnection },
    { name: 'API Authentication', result: testResults.apiAuthentication }
  ];

  let passedTests = 0;
  tests.forEach(test => {
    const status = test.result ? '✅ PASS' : '❌ FAIL';
    console.log(`${status} ${test.name}`);
    if (test.result) passedTests++;
  });

  console.log('');
  console.log(`Tests Passed: ${passedTests}/${tests.length}`);
  
  if (testResults.socketTransport) {
    console.log(`Socket.IO Transport: ${testResults.socketTransport}`);
  }

  testResults.overallSuccess = passedTests === tests.length;
  
  if (testResults.overallSuccess) {
    console.log('🎉 All tests passed! Production deployment fixes are working correctly.');
  } else {
    console.log('⚠️ Some tests failed. Please check the deployment configuration.');
  }

  console.log('');
  console.log('📋 Next Steps:');
  if (!testResults.apiHealthCheck) {
    console.log('- Check if backend server is running and accessible');
    console.log('- Verify web server proxy configuration for /api/ routes');
  }
  if (!testResults.corsHeaders) {
    console.log('- Check CORS configuration in backend server');
    console.log('- Verify production domain is in allowed origins');
  }
  if (!testResults.socketConnection) {
    console.log('- Check web server proxy configuration for /socket.io/ routes');
    console.log('- Verify WebSocket upgrade headers are properly configured');
    console.log('- Check if backend Socket.IO server is running');
  }
  if (!testResults.apiAuthentication) {
    console.log('- Check API authentication middleware configuration');
    console.log('- Verify API routes are properly configured');
  }
}

/**
 * Main Test Runner
 */
async function runTests() {
  try {
    await testApiHealthCheck();
    await testCorsHeaders();
    await testSocketConnection();
    await testApiAuthentication();
    
    generateTestReport();
  } catch (error) {
    console.error('❌ Test runner failed:', error);
  }
}

// Run tests
runTests();
