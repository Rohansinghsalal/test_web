#!/usr/bin/env node

/**
 * Production Environment Verification Script
 * Verifies all environment variables and settings are correct for production
 */

const fs = require('fs');
const path = require('path');

console.log('🔍 Production Environment Verification');
console.log('=====================================');
console.log('Checking all environment variables and settings...');
console.log('');

// Configuration paths (adjust as needed)
const BACKEND_PATH = process.env.BACKEND_PATH || '/var/www/indikriti-backend';
const FRONTEND_PATH = process.env.FRONTEND_PATH || '/var/www/indikriti.com/admin';

// Verification results
const verification = {
  backendEnv: false,
  frontendEnv: false,
  backendConfig: false,
  frontendConfig: false,
  databaseConfig: false,
  sslConfig: false,
  overallStatus: false
};

/**
 * Check Backend Environment Variables
 */
function checkBackendEnvironment() {
  console.log('🖥️  Backend Environment Check');
  console.log('-----------------------------');
  
  const envPath = path.join(BACKEND_PATH, '.env');
  
  if (!fs.existsSync(envPath)) {
    console.log('❌ Backend .env file not found');
    console.log(`   Expected location: ${envPath}`);
    return false;
  }
  
  try {
    const envContent = fs.readFileSync(envPath, 'utf8');
    console.log('✅ Backend .env file found');
    
    // Check required environment variables
    const requiredVars = [
      'NODE_ENV',
      'PORT',
      'DB_HOST',
      'DB_USER',
      'DB_PASSWORD',
      'DB_NAME',
      'JWT_SECRET'
    ];
    
    const missingVars = [];
    
    requiredVars.forEach(varName => {
      if (!envContent.includes(`${varName}=`)) {
        missingVars.push(varName);
      } else {
        console.log(`   ✅ ${varName} is set`);
      }
    });
    
    if (missingVars.length > 0) {
      console.log('❌ Missing environment variables:');
      missingVars.forEach(varName => {
        console.log(`   - ${varName}`);
      });
      return false;
    }
    
    // Check NODE_ENV is set to production
    if (envContent.includes('NODE_ENV=production')) {
      console.log('   ✅ NODE_ENV is set to production');
    } else {
      console.log('   ⚠️  NODE_ENV should be set to production');
    }
    
    // Check PORT is set to 5001
    if (envContent.includes('PORT=5001')) {
      console.log('   ✅ PORT is set to 5001');
    } else {
      console.log('   ⚠️  PORT should be set to 5001');
    }
    
    return true;
    
  } catch (error) {
    console.log(`❌ Error reading backend .env file: ${error.message}`);
    return false;
  }
}

/**
 * Check Frontend Environment Configuration
 */
function checkFrontendEnvironment() {
  console.log('');
  console.log('🌐 Frontend Environment Check');
  console.log('-----------------------------');
  
  const envProdPath = path.join(FRONTEND_PATH, '../.env.production');
  
  if (!fs.existsSync(envProdPath)) {
    console.log('❌ Frontend .env.production file not found');
    console.log(`   Expected location: ${envProdPath}`);
    return false;
  }
  
  try {
    const envContent = fs.readFileSync(envProdPath, 'utf8');
    console.log('✅ Frontend .env.production file found');
    
    // Check API URL
    if (envContent.includes('VITE_API_URL=https://indikriti.com/api/v1')) {
      console.log('   ✅ VITE_API_URL is correctly set to production');
    } else {
      console.log('   ❌ VITE_API_URL is not set to https://indikriti.com/api/v1');
      return false;
    }
    
    // Check Socket URL
    if (envContent.includes('VITE_SOCKET_URL=https://indikriti.com')) {
      console.log('   ✅ VITE_SOCKET_URL is correctly set to production');
    } else {
      console.log('   ❌ VITE_SOCKET_URL is not set to https://indikriti.com');
      return false;
    }
    
    // Check NODE_ENV
    if (envContent.includes('VITE_NODE_ENV=production')) {
      console.log('   ✅ VITE_NODE_ENV is set to production');
    } else {
      console.log('   ⚠️  VITE_NODE_ENV should be set to production');
    }
    
    return true;
    
  } catch (error) {
    console.log(`❌ Error reading frontend .env.production file: ${error.message}`);
    return false;
  }
}

/**
 * Check Backend Configuration Files
 */
function checkBackendConfiguration() {
  console.log('');
  console.log('⚙️  Backend Configuration Check');
  console.log('-------------------------------');
  
  // Check server.js exists
  const serverPath = path.join(BACKEND_PATH, 'server.js');
  if (!fs.existsSync(serverPath)) {
    console.log('❌ Backend server.js not found');
    return false;
  }
  console.log('✅ Backend server.js found');
  
  // Check package.json
  const packagePath = path.join(BACKEND_PATH, 'package.json');
  if (!fs.existsSync(packagePath)) {
    console.log('❌ Backend package.json not found');
    return false;
  }
  
  try {
    const packageContent = JSON.parse(fs.readFileSync(packagePath, 'utf8'));
    console.log('✅ Backend package.json found');
    
    // Check start script
    if (packageContent.scripts && packageContent.scripts.start) {
      console.log('   ✅ Start script is defined');
    } else {
      console.log('   ❌ Start script is not defined');
      return false;
    }
    
    // Check required dependencies
    const requiredDeps = ['express', 'socket.io', 'sequelize', 'cors'];
    const missingDeps = [];
    
    requiredDeps.forEach(dep => {
      if (!packageContent.dependencies || !packageContent.dependencies[dep]) {
        missingDeps.push(dep);
      }
    });
    
    if (missingDeps.length > 0) {
      console.log('   ❌ Missing dependencies:');
      missingDeps.forEach(dep => console.log(`     - ${dep}`));
      return false;
    }
    console.log('   ✅ All required dependencies are present');
    
    return true;
    
  } catch (error) {
    console.log(`❌ Error reading backend package.json: ${error.message}`);
    return false;
  }
}

/**
 * Check Frontend Build Configuration
 */
function checkFrontendConfiguration() {
  console.log('');
  console.log('🏗️  Frontend Configuration Check');
  console.log('--------------------------------');
  
  // Check if frontend is built
  const distPath = path.join(FRONTEND_PATH, '../dist');
  if (!fs.existsSync(distPath)) {
    console.log('❌ Frontend dist directory not found');
    console.log('   Run: npm run build in frontend directory');
    return false;
  }
  console.log('✅ Frontend dist directory found');
  
  // Check index.html exists
  const indexPath = path.join(distPath, 'index.html');
  if (!fs.existsSync(indexPath)) {
    console.log('❌ Frontend index.html not found in dist');
    return false;
  }
  console.log('✅ Frontend index.html found');
  
  // Check if assets exist
  const assetsPath = path.join(distPath, 'assets');
  if (!fs.existsSync(assetsPath)) {
    console.log('❌ Frontend assets directory not found');
    return false;
  }
  console.log('✅ Frontend assets directory found');
  
  return true;
}

/**
 * Check Database Configuration
 */
function checkDatabaseConfiguration() {
  console.log('');
  console.log('🗄️  Database Configuration Check');
  console.log('--------------------------------');
  
  // Check database connection file
  const dbPath = path.join(BACKEND_PATH, 'database/connection.js');
  if (!fs.existsSync(dbPath)) {
    console.log('❌ Database connection file not found');
    return false;
  }
  console.log('✅ Database connection file found');
  
  // Check models directory
  const modelsPath = path.join(BACKEND_PATH, 'models');
  if (!fs.existsSync(modelsPath)) {
    console.log('❌ Models directory not found');
    return false;
  }
  console.log('✅ Models directory found');
  
  return true;
}

/**
 * Check SSL Configuration
 */
function checkSSLConfiguration() {
  console.log('');
  console.log('🔒 SSL Configuration Check');
  console.log('--------------------------');
  
  // Common SSL certificate locations
  const sslPaths = [
    '/etc/ssl/certs/indikriti.com.crt',
    '/etc/letsencrypt/live/indikriti.com/fullchain.pem',
    '/etc/ssl/indikriti.com/certificate.crt'
  ];
  
  let sslFound = false;
  
  sslPaths.forEach(sslPath => {
    if (fs.existsSync(sslPath)) {
      console.log(`✅ SSL certificate found: ${sslPath}`);
      sslFound = true;
    }
  });
  
  if (!sslFound) {
    console.log('⚠️  SSL certificate not found in common locations');
    console.log('   Make sure SSL is properly configured for HTTPS');
  }
  
  return sslFound;
}

/**
 * Generate Environment Report
 */
function generateEnvironmentReport() {
  console.log('');
  console.log('📊 Environment Verification Report');
  console.log('==================================');
  
  const checks = [
    { name: 'Backend Environment', result: verification.backendEnv },
    { name: 'Frontend Environment', result: verification.frontendEnv },
    { name: 'Backend Configuration', result: verification.backendConfig },
    { name: 'Frontend Configuration', result: verification.frontendConfig },
    { name: 'Database Configuration', result: verification.databaseConfig },
    { name: 'SSL Configuration', result: verification.sslConfig }
  ];
  
  let passedChecks = 0;
  
  checks.forEach(check => {
    const status = check.result ? '✅ PASS' : '❌ FAIL';
    console.log(`${status} ${check.name}`);
    if (check.result) passedChecks++;
  });
  
  console.log('');
  console.log(`Checks Passed: ${passedChecks}/${checks.length}`);
  
  verification.overallStatus = passedChecks === checks.length;
  
  if (verification.overallStatus) {
    console.log('🎉 All environment checks passed! Production setup is correct.');
  } else {
    console.log('⚠️  Some environment checks failed. Please fix the issues above.');
  }
  
  console.log('');
  console.log('📋 Next Steps:');
  
  if (!verification.backendEnv) {
    console.log('- Create/fix backend .env file with production settings');
  }
  if (!verification.frontendEnv) {
    console.log('- Create/fix frontend .env.production file');
  }
  if (!verification.backendConfig) {
    console.log('- Install backend dependencies: npm install');
  }
  if (!verification.frontendConfig) {
    console.log('- Build frontend: npm run build');
  }
  if (!verification.databaseConfig) {
    console.log('- Check database connection and models');
  }
  if (!verification.sslConfig) {
    console.log('- Configure SSL certificate for HTTPS');
  }
  
  console.log('');
  console.log('🚀 After fixing issues, run:');
  console.log('1. sudo bash fix-production-server.sh');
  console.log('2. bash test-backend-connectivity.sh');
  console.log('3. Test admin panel: https://indikriti.com/admin');
}

/**
 * Main Verification Runner
 */
async function runVerification() {
  try {
    verification.backendEnv = checkBackendEnvironment();
    verification.frontendEnv = checkFrontendEnvironment();
    verification.backendConfig = checkBackendConfiguration();
    verification.frontendConfig = checkFrontendConfiguration();
    verification.databaseConfig = checkDatabaseConfiguration();
    verification.sslConfig = checkSSLConfiguration();
    
    generateEnvironmentReport();
    
  } catch (error) {
    console.error('❌ Verification failed:', error);
  }
}

// Run verification
runVerification();
