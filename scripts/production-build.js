/**
 * Production Build Script
 * Prepares the backend application for production deployment
 */

const { spawn } = require('child_process');
const fs = require('fs');
const path = require('path');

// Colors for console output
const colors = {
  reset: '\x1b[0m',
  bright: '\x1b[1m',
  red: '\x1b[31m',
  green: '\x1b[32m',
  yellow: '\x1b[33m',
  blue: '\x1b[34m',
  magenta: '\x1b[35m',
  cyan: '\x1b[36m'
};

const log = (message, color = colors.cyan) => {
  console.log(`${color}${message}${colors.reset}`);
};

const success = (message) => log(`✅ ${message}`, colors.green);
const warning = (message) => log(`⚠️  ${message}`, colors.yellow);
const error = (message) => log(`❌ ${message}`, colors.red);
const info = (message) => log(`ℹ️  ${message}`, colors.blue);

/**
 * Run a command and return a promise
 */
const runCommand = (command, args = [], options = {}) => {
  return new Promise((resolve, reject) => {
    const child = spawn(command, args, {
      stdio: 'inherit',
      shell: true,
      ...options
    });

    child.on('close', (code) => {
      if (code === 0) {
        resolve(code);
      } else {
        reject(new Error(`Command failed with exit code ${code}`));
      }
    });

    child.on('error', (err) => {
      reject(err);
    });
  });
};

/**
 * Check if required files exist
 */
const checkRequiredFiles = () => {
  const requiredFiles = [
    'server.js',
    'package.json',
    'config/database.js',
    'models/index.js'
  ];

  const missingFiles = [];

  for (const file of requiredFiles) {
    if (!fs.existsSync(path.join(__dirname, '..', file))) {
      missingFiles.push(file);
    }
  }

  if (missingFiles.length > 0) {
    error(`Missing required files: ${missingFiles.join(', ')}`);
    return false;
  }

  success('All required files present');
  return true;
};

/**
 * Test database connection
 */
const testDatabase = async () => {
  try {
    info('Testing database connection...');
    await runCommand('npm', ['run', 'db:test']);
    success('Database connection test passed');
    return true;
  } catch (err) {
    error('Database connection test failed');
    return false;
  }
};

/**
 * Run tests if available
 */
const runTests = async () => {
  try {
    info('Running tests...');
    await runCommand('npm', ['test']);
    success('All tests passed');
    return true;
  } catch (err) {
    warning('Tests failed or not available');
    return false;
  }
};

/**
 * Check environment configuration
 */
const checkEnvironment = () => {
  info('Checking environment configuration...');
  
  const requiredEnvVars = [
    'NODE_ENV',
    'JWT_SECRET'
  ];

  const missingVars = [];

  for (const envVar of requiredEnvVars) {
    if (!process.env[envVar]) {
      missingVars.push(envVar);
    }
  }

  if (missingVars.length > 0) {
    warning(`Missing environment variables: ${missingVars.join(', ')}`);
    warning('Make sure to set these in production');
  } else {
    success('Environment configuration looks good');
  }

  return missingVars.length === 0;
};

/**
 * Create necessary directories
 */
const createDirectories = () => {
  info('Creating necessary directories...');
  
  const directories = [
    'storage/logs',
    'storage/uploads'
  ];

  for (const dir of directories) {
    const fullPath = path.join(__dirname, '..', dir);
    if (!fs.existsSync(fullPath)) {
      fs.mkdirSync(fullPath, { recursive: true });
      success(`Created directory: ${dir}`);
    }
  }

  success('Directory structure verified');
};

/**
 * Validate package.json
 */
const validatePackageJson = () => {
  info('Validating package.json...');
  
  try {
    const packageJson = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'package.json'), 'utf8'));
    
    const requiredScripts = ['start', 'start:prod'];
    const missingScripts = requiredScripts.filter(script => !packageJson.scripts[script]);
    
    if (missingScripts.length > 0) {
      warning(`Missing scripts in package.json: ${missingScripts.join(', ')}`);
    } else {
      success('Package.json scripts validated');
    }

    const requiredDeps = ['express', 'sequelize'];
    const missingDeps = requiredDeps.filter(dep => !packageJson.dependencies[dep]);
    
    if (missingDeps.length > 0) {
      error(`Missing required dependencies: ${missingDeps.join(', ')}`);
      return false;
    } else {
      success('Required dependencies present');
    }

    return true;
  } catch (err) {
    error('Failed to validate package.json');
    return false;
  }
};

/**
 * Generate build info
 */
const generateBuildInfo = () => {
  info('Generating build information...');
  
  const buildInfo = {
    buildTime: new Date().toISOString(),
    nodeVersion: process.version,
    platform: process.platform,
    arch: process.arch,
    environment: process.env.NODE_ENV || 'development',
    version: require('../package.json').version
  };

  const buildInfoPath = path.join(__dirname, '..', 'build-info.json');
  fs.writeFileSync(buildInfoPath, JSON.stringify(buildInfo, null, 2));
  
  success('Build information generated');
  return buildInfo;
};

/**
 * Main build process
 */
const main = async () => {
  console.log(`${colors.bright}${colors.magenta}`);
  console.log('╔══════════════════════════════════════════════════════════════╗');
  console.log('║                    🏗️  PRODUCTION BUILD                      ║');
  console.log('║                   Indikriti Backend                         ║');
  console.log('╚══════════════════════════════════════════════════════════════╝');
  console.log(colors.reset);

  let buildSuccess = true;

  try {
    // Step 1: Check required files
    if (!checkRequiredFiles()) {
      buildSuccess = false;
    }

    // Step 2: Validate package.json
    if (!validatePackageJson()) {
      buildSuccess = false;
    }

    // Step 3: Check environment
    checkEnvironment();

    // Step 4: Create directories
    createDirectories();

    // Step 5: Test database connection
    if (!await testDatabase()) {
      warning('Database connection failed - ensure database is configured in production');
    }

    // Step 6: Run tests (optional)
    await runTests();

    // Step 7: Generate build info
    const buildInfo = generateBuildInfo();

    if (buildSuccess) {
      console.log('\n' + colors.green + '🎉 BUILD SUCCESSFUL!' + colors.reset);
      console.log('\n' + colors.cyan + '📋 Build Summary:' + colors.reset);
      console.log(`   Build Time: ${buildInfo.buildTime}`);
      console.log(`   Node Version: ${buildInfo.nodeVersion}`);
      console.log(`   Platform: ${buildInfo.platform}`);
      console.log(`   Environment: ${buildInfo.environment}`);
      console.log(`   Version: ${buildInfo.version}`);
      
      console.log('\n' + colors.yellow + '🚀 Next Steps:' + colors.reset);
      console.log('   1. Deploy to your production server');
      console.log('   2. Set environment variables');
      console.log('   3. Run: npm run seed:production');
      console.log('   4. Start: npm run start:prod');
      
      process.exit(0);
    } else {
      throw new Error('Build validation failed');
    }

  } catch (err) {
    console.log('\n' + colors.red + '💥 BUILD FAILED!' + colors.reset);
    error(err.message);
    
    console.log('\n' + colors.yellow + '🔧 Troubleshooting:' + colors.reset);
    console.log('   1. Check all required files are present');
    console.log('   2. Verify package.json configuration');
    console.log('   3. Ensure database is accessible');
    console.log('   4. Check environment variables');
    
    process.exit(1);
  }
};

// Start the build process
main().catch((err) => {
  error('Unexpected error during build');
  console.error(err);
  process.exit(1);
});
