/**
 * Development Server Starter
 * Handles database seeding gracefully and starts the development server
 */

const { spawn } = require('child_process');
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
 * Test database connection
 */
const testDatabase = async () => {
  try {
    info('Testing database connection...');
    await runCommand('npm', ['run', 'db:test']);
    success('Database connection successful');
    return true;
  } catch (err) {
    warning('Database connection failed, but continuing...');
    return false;
  }
};

/**
 * Run essential seeding
 */
const runSeeding = async () => {
  try {
    info('Running essential database seeding...');
    await runCommand('npm', ['run', 'seed:essential']);
    success('Database seeding completed successfully');
    return true;
  } catch (err) {
    warning('Database seeding failed, but continuing with server start...');
    warning('You may need to set up the database manually');
    return false;
  }
};

/**
 * Start the development server
 */
const startDevServer = async () => {
  try {
    info('Starting development server...');
    success('🚀 Development server starting...');
    success('📡 Server will be available at: http://localhost:5001');
    success('📊 API endpoints: http://localhost:5001/api/v1');
    success('🔧 Press Ctrl+C to stop the server');
    
    // Start the server (this will keep running)
    await runCommand('npm', ['run', 'start:dev']);
  } catch (err) {
    error('Failed to start development server');
    error(err.message);
    process.exit(1);
  }
};

/**
 * Main development startup process
 */
const main = async () => {
  console.log(`${colors.bright}${colors.magenta}`);
  console.log('╔══════════════════════════════════════════════════════════════╗');
  console.log('║                    🚀 INDIKRITI BACKEND                      ║');
  console.log('║                   Development Server                        ║');
  console.log('╚══════════════════════════════════════════════════════════════╝');
  console.log(colors.reset);

  try {
    // Step 1: Test database connection
    const dbConnected = await testDatabase();
    
    // Step 2: Run seeding (optional, continue even if it fails)
    if (dbConnected) {
      await runSeeding();
    } else {
      warning('Skipping database seeding due to connection issues');
    }
    
    // Step 3: Start development server
    await startDevServer();
    
  } catch (err) {
    error('Development server startup failed');
    error(err.message);
    
    console.log('\n' + colors.yellow + '🔧 Troubleshooting Tips:' + colors.reset);
    console.log('  1. Check if your database server is running');
    console.log('  2. Verify database credentials in .env file');
    console.log('  3. Try running: npm run dev:no-seed');
    console.log('  4. Check logs for more details');
    
    process.exit(1);
  }
};

// Handle graceful shutdown
process.on('SIGINT', () => {
  console.log('\n' + colors.yellow + '🛑 Shutting down development server...' + colors.reset);
  process.exit(0);
});

process.on('SIGTERM', () => {
  console.log('\n' + colors.yellow + '🛑 Shutting down development server...' + colors.reset);
  process.exit(0);
});

// Start the development process
main().catch((err) => {
  error('Unexpected error during startup');
  console.error(err);
  process.exit(1);
});
