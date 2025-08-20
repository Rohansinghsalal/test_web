#!/usr/bin/env node

/**
 * Production Backend Diagnostic Script
 * Tests backend server connectivity and identifies configuration issues
 */

const axios = require('axios');
const { exec } = require('child_process');
const util = require('util');
const execAsync = util.promisify(exec);

// Configuration
const PRODUCTION_DOMAIN = 'indikriti.com';
const BACKEND_PORT = 5001;
const API_ENDPOINTS = [
  '/',
  '/api/v1',
  '/api/v1/auth/me',
  '/socket.io/',
  '/socket.io/socket.io.js'
];

console.log('🔍 Production Backend Diagnostic Tool');
console.log('=====================================');
console.log(`Domain: ${PRODUCTION_DOMAIN}`);
console.log(`Expected Backend Port: ${BACKEND_PORT}`);
console.log('');

// Test results
const diagnostics = {
  directBackendAccess: false,
  proxyConfiguration: false,
  apiEndpoints: {},
  serverProcesses: [],
  networkConnectivity: false,
  sslConfiguration: false
};

/**
 * Test 1: Direct Backend Server Access
 */
async function testDirectBackendAccess() {
  console.log('🖥️  Test 1: Direct Backend Server Access');
  console.log('----------------------------------------');
  
  try {
    // Test if backend is running on localhost:5001
    const response = await axios.get(`http://localhost:${BACKEND_PORT}`, {
      timeout: 5000
    });
    
    console.log('✅ Backend server is running locally');
    console.log(`   Status: ${response.status}`);
    console.log(`   Response: ${JSON.stringify(response.data, null, 2)}`);
    diagnostics.directBackendAccess = true;
    
  } catch (error) {
    console.log('❌ Backend server is NOT accessible locally');
    console.log(`   Error: ${error.message}`);
    
    if (error.code === 'ECONNREFUSED') {
      console.log('   → Backend server is not running on port 5001');
    } else if (error.code === 'ETIMEDOUT') {
      console.log('   → Backend server is not responding (timeout)');
    }
  }
  console.log('');
}

/**
 * Test 2: Production Domain API Access
 */
async function testProductionApiAccess() {
  console.log('🌐 Test 2: Production Domain API Access');
  console.log('---------------------------------------');
  
  for (const endpoint of API_ENDPOINTS) {
    const url = `https://${PRODUCTION_DOMAIN}${endpoint}`;
    
    try {
      const response = await axios.get(url, {
        timeout: 10000,
        validateStatus: function (status) {
          return status < 500; // Accept 4xx as valid responses
        }
      });
      
      console.log(`✅ ${endpoint}: ${response.status} ${response.statusText}`);
      diagnostics.apiEndpoints[endpoint] = {
        status: response.status,
        accessible: true,
        error: null
      };
      
    } catch (error) {
      console.log(`❌ ${endpoint}: ${error.message}`);
      
      let errorType = 'Unknown';
      if (error.code === 'ENOTFOUND') {
        errorType = 'DNS Resolution Failed';
      } else if (error.code === 'ECONNREFUSED') {
        errorType = 'Connection Refused';
      } else if (error.code === 'ETIMEDOUT') {
        errorType = 'Connection Timeout';
      } else if (error.response) {
        errorType = `HTTP ${error.response.status}`;
      }
      
      console.log(`   → Error Type: ${errorType}`);
      
      diagnostics.apiEndpoints[endpoint] = {
        status: error.response?.status || null,
        accessible: false,
        error: errorType
      };
    }
  }
  console.log('');
}

/**
 * Test 3: Server Process Check
 */
async function checkServerProcesses() {
  console.log('⚙️  Test 3: Server Process Check');
  console.log('--------------------------------');
  
  try {
    // Check for Node.js processes
    const { stdout: nodeProcesses } = await execAsync('ps aux | grep node | grep -v grep || echo "No Node.js processes found"');
    console.log('Node.js Processes:');
    console.log(nodeProcesses);
    
    // Check for processes on port 5001
    const { stdout: portProcesses } = await execAsync('netstat -tlnp 2>/dev/null | grep :5001 || echo "No processes on port 5001"');
    console.log('Processes on port 5001:');
    console.log(portProcesses);
    
    // Check for Nginx/Apache processes
    const { stdout: webServerProcesses } = await execAsync('ps aux | grep -E "(nginx|apache|httpd)" | grep -v grep || echo "No web server processes found"');
    console.log('Web Server Processes:');
    console.log(webServerProcesses);
    
  } catch (error) {
    console.log(`❌ Process check failed: ${error.message}`);
  }
  console.log('');
}

/**
 * Test 4: Network Connectivity
 */
async function testNetworkConnectivity() {
  console.log('🌍 Test 4: Network Connectivity');
  console.log('-------------------------------');
  
  try {
    // Test basic domain connectivity
    const response = await axios.get(`https://${PRODUCTION_DOMAIN}`, {
      timeout: 10000
    });
    
    console.log('✅ Domain is accessible');
    console.log(`   Status: ${response.status}`);
    diagnostics.networkConnectivity = true;
    
    // Test SSL certificate
    console.log('✅ SSL certificate is working');
    diagnostics.sslConfiguration = true;
    
  } catch (error) {
    console.log('❌ Domain connectivity issues');
    console.log(`   Error: ${error.message}`);
    
    if (error.code === 'CERT_HAS_EXPIRED') {
      console.log('   → SSL certificate has expired');
    } else if (error.code === 'ENOTFOUND') {
      console.log('   → DNS resolution failed');
    }
  }
  console.log('');
}

/**
 * Test 5: Web Server Configuration Check
 */
async function checkWebServerConfiguration() {
  console.log('🔧 Test 5: Web Server Configuration');
  console.log('-----------------------------------');
  
  try {
    // Check Nginx configuration
    const { stdout: nginxConfig } = await execAsync('nginx -t 2>&1 || echo "Nginx not found or configuration error"');
    console.log('Nginx Configuration Test:');
    console.log(nginxConfig);
    
    // Check if Nginx sites are enabled
    const { stdout: nginxSites } = await execAsync('ls -la /etc/nginx/sites-enabled/ 2>/dev/null || echo "Nginx sites directory not found"');
    console.log('Nginx Enabled Sites:');
    console.log(nginxSites);
    
  } catch (error) {
    console.log(`❌ Web server configuration check failed: ${error.message}`);
  }
  console.log('');
}

/**
 * Generate Diagnostic Report
 */
function generateDiagnosticReport() {
  console.log('📊 Diagnostic Report');
  console.log('====================');
  
  // Backend Server Status
  console.log('Backend Server Status:');
  if (diagnostics.directBackendAccess) {
    console.log('✅ Backend server is running locally on port 5001');
  } else {
    console.log('❌ Backend server is NOT running locally on port 5001');
    console.log('   → CRITICAL: Start the backend server first');
  }
  
  // API Endpoint Analysis
  console.log('\nAPI Endpoint Analysis:');
  Object.entries(diagnostics.apiEndpoints).forEach(([endpoint, result]) => {
    const status = result.accessible ? '✅' : '❌';
    console.log(`${status} ${endpoint}: ${result.error || result.status}`);
  });
  
  // Network Connectivity
  console.log('\nNetwork Connectivity:');
  console.log(diagnostics.networkConnectivity ? '✅ Domain accessible' : '❌ Domain not accessible');
  console.log(diagnostics.sslConfiguration ? '✅ SSL working' : '❌ SSL issues');
  
  // Root Cause Analysis
  console.log('\n🔍 Root Cause Analysis:');
  
  if (!diagnostics.directBackendAccess) {
    console.log('🚨 PRIMARY ISSUE: Backend Node.js server is not running');
    console.log('   → The backend server must be started on port 5001');
    console.log('   → Check if the server process crashed or was never started');
  }
  
  const apiFailures = Object.values(diagnostics.apiEndpoints).filter(r => !r.accessible);
  if (apiFailures.length > 0) {
    console.log('🚨 SECONDARY ISSUE: Web server proxy configuration');
    console.log('   → API endpoints are not being proxied to the backend');
    console.log('   → Check Nginx/Apache configuration for /api/v1/ and /socket.io/ routes');
  }
  
  // Action Items
  console.log('\n📋 Required Actions:');
  console.log('1. Start the backend Node.js server:');
  console.log('   cd /path/to/backend && npm start');
  console.log('   OR: node server.js');
  console.log('   OR: pm2 start ecosystem.config.js');
  
  console.log('\n2. Configure web server proxy (if backend is running):');
  console.log('   Add proxy configuration for /api/v1/ → http://localhost:5001/api/v1/');
  console.log('   Add proxy configuration for /socket.io/ → http://localhost:5001/socket.io/');
  
  console.log('\n3. Verify backend is accessible:');
  console.log('   curl http://localhost:5001');
  console.log('   curl http://localhost:5001/api/v1');
  
  console.log('\n4. Test proxy configuration:');
  console.log(`   curl https://${PRODUCTION_DOMAIN}/api/v1`);
  console.log(`   curl https://${PRODUCTION_DOMAIN}/socket.io/`);
}

/**
 * Main Diagnostic Runner
 */
async function runDiagnostics() {
  try {
    await testDirectBackendAccess();
    await testProductionApiAccess();
    await checkServerProcesses();
    await testNetworkConnectivity();
    await checkWebServerConfiguration();
    
    generateDiagnosticReport();
    
  } catch (error) {
    console.error('❌ Diagnostic runner failed:', error);
  }
}

// Run diagnostics
runDiagnostics();
