/**
 * Production Cleanup Script
 * Removes unused files and optimizes the backend for production deployment
 */

const fs = require('fs');
const path = require('path');
const logger = require('../utils/logger');

// Files and directories to remove for production
const CLEANUP_ITEMS = {
  // Unused migration files (keeping only essential ones)
  migrations: [
    'database/migrations/001_create_users_table.js',
    'database/migrations/002_create_roles_table.js',
    'database/migrations/003_create_permissions_table.js',
    'database/migrations/004_create_companies_table.js',
    'database/migrations/005_create_products_table.js',
    'database/migrations/005_create_role_permissions_table.js',
    'database/migrations/006_create_categories_table.js',
    'database/migrations/007_create_orders_table.js',
    'database/migrations/008_create_customers_table.js',
    'database/migrations/009_create_inventory_table.js',
    'database/migrations/010_create_referrals_table.js',
    'database/migrations/011_create_payments_table.js',
    'database/migrations/012_create_pos_transactions_table.js',
    'database/migrations/013_create_support_tickets_table.js',
    'database/migrations/014_create_audit_logs_table.js',
    'database/migrations/015_create_cms_pages_table.js',
    'database/migrations/016_create_admins_table.js',
    'database/migrations/017_create_employees_table.js',
    'database/migrations/020_create_pos_system_tables.js',
    'database/migrations/020_restructure_brand_categories.js',
    'database/migrations/021_enhanced_4level_hierarchy.js'
  ],
  
  // Unused seeder files (keeping only essential ones)
  seeders: [
    'database/seeds/AdminSeeder.js',
    'database/seeds/CategorySeeder.js',
    'database/seeds/CompanySeeder.js',
    'database/seeds/EmployeeSeeder.js',
    'database/seeds/PermissionSeeder.js',
    'database/seeds/ProductHierarchySeeder.js',
    'database/seeds/RoleSeeder.js',
    'database/seeds/UserSeeder.js'
  ],
  
  // Development and testing files
  devFiles: [
    'bash.exe.stackdump',
    'create-admin.js',
    'fix-admin-table.js',
    'fix-database-schema.js',
    'fix-db.js',
    'fix-missing-last-login-column.js',
    'fix-schema-for-seeders.js',
    'server-dev.js',
    'setup-database.js',
    'setup-db.js',
    'dev-server.js',
    'database/migrator.js',
    'database/run-migration.js',
    'database/runSeeders.js',
    'database/seed-product-types.js',
    'database/seeder.js',
    'database/simple-migrator.js',
    'database/fixed-connection.js'
  ],
  
  // Test files
  testFiles: [
    'tests/pos.test.js',
    'tests/test-app.js',
    'tests/test-auth.js',
    'tests/test-login.js',
    'tests/test-login2.js',
    'tests/test-models.js',
    'tests/test-server.js'
  ],
  
  // Documentation files (optional - keep if needed)
  docs: [
    'NEXT_STEPS.md',
    'README.md',
    'docs/POS_SYSTEM.md'
  ],
  
  // Script files (development utilities)
  scripts: [
    'scripts/createDefaultCompany.js',
    'scripts/fixCompanyConstraint.js'
  ]
};

/**
 * Remove a file or directory
 */
const removeItem = (itemPath) => {
  const fullPath = path.join(__dirname, '..', itemPath);
  
  try {
    if (fs.existsSync(fullPath)) {
      const stats = fs.statSync(fullPath);
      
      if (stats.isDirectory()) {
        fs.rmSync(fullPath, { recursive: true, force: true });
        logger.info(`🗂️  Removed directory: ${itemPath}`);
      } else {
        fs.unlinkSync(fullPath);
        logger.info(`📄 Removed file: ${itemPath}`);
      }
      
      return true;
    } else {
      logger.warn(`⚠️  Item not found: ${itemPath}`);
      return false;
    }
  } catch (error) {
    logger.error(`❌ Failed to remove ${itemPath}:`, error.message);
    return false;
  }
};

/**
 * Create production-optimized package.json
 */
const optimizePackageJson = () => {
  try {
    const packagePath = path.join(__dirname, '..', 'package.json');
    const packageJson = JSON.parse(fs.readFileSync(packagePath, 'utf8'));
    
    // Remove development dependencies for production
    delete packageJson.devDependencies;
    
    // Update scripts for production
    packageJson.scripts = {
      start: 'NODE_ENV=production node server.js',
      'start:prod': 'NODE_ENV=production node server.js',
      'seed:production': 'node database/production-seeder.js --production',
      'seed:essential': 'node database/production-seeder.js --essential-only',
      'db:test': 'node -e "require(\'./database/connection\').testConnection().then(r => process.exit(r ? 0 : 1))"',
      'pm2:start': 'pm2 start ecosystem.config.js --env production',
      'pm2:stop': 'pm2 stop ecosystem.config.js',
      'pm2:restart': 'pm2 restart ecosystem.config.js',
      'pm2:logs': 'pm2 logs'
    };
    
    // Write optimized package.json
    fs.writeFileSync(packagePath, JSON.stringify(packageJson, null, 2));
    logger.info('📦 Optimized package.json for production');
    
  } catch (error) {
    logger.error('❌ Failed to optimize package.json:', error);
  }
};

/**
 * Main cleanup function
 */
const runCleanup = async (options = {}) => {
  const {
    removeMigrations = true,
    removeSeeders = true,
    removeDevFiles = true,
    removeTestFiles = true,
    removeDocs = false,
    removeScripts = true,
    optimizePackage = true
  } = options;
  
  logger.info('🧹 Starting production cleanup...');
  
  let removedCount = 0;
  let totalCount = 0;
  
  // Remove migrations
  if (removeMigrations) {
    logger.info('🔄 Removing unused migration files...');
    for (const item of CLEANUP_ITEMS.migrations) {
      totalCount++;
      if (removeItem(item)) removedCount++;
    }
  }
  
  // Remove seeders
  if (removeSeeders) {
    logger.info('🔄 Removing unused seeder files...');
    for (const item of CLEANUP_ITEMS.seeders) {
      totalCount++;
      if (removeItem(item)) removedCount++;
    }
  }
  
  // Remove development files
  if (removeDevFiles) {
    logger.info('🔄 Removing development files...');
    for (const item of CLEANUP_ITEMS.devFiles) {
      totalCount++;
      if (removeItem(item)) removedCount++;
    }
  }
  
  // Remove test files
  if (removeTestFiles) {
    logger.info('🔄 Removing test files...');
    for (const item of CLEANUP_ITEMS.testFiles) {
      totalCount++;
      if (removeItem(item)) removedCount++;
    }
  }
  
  // Remove documentation (optional)
  if (removeDocs) {
    logger.info('🔄 Removing documentation files...');
    for (const item of CLEANUP_ITEMS.docs) {
      totalCount++;
      if (removeItem(item)) removedCount++;
    }
  }
  
  // Remove script files
  if (removeScripts) {
    logger.info('🔄 Removing script files...');
    for (const item of CLEANUP_ITEMS.scripts) {
      totalCount++;
      if (removeItem(item)) removedCount++;
    }
  }
  
  // Optimize package.json
  if (optimizePackage) {
    optimizePackageJson();
  }
  
  logger.info(`✅ Cleanup completed! Removed ${removedCount}/${totalCount} items`);
  
  // Create cleanup summary
  const summary = {
    totalItems: totalCount,
    removedItems: removedCount,
    skippedItems: totalCount - removedCount,
    timestamp: new Date().toISOString()
  };
  
  // Save cleanup log
  const logPath = path.join(__dirname, '..', 'storage', 'logs', 'production-cleanup.json');
  fs.writeFileSync(logPath, JSON.stringify(summary, null, 2));
  
  return summary;
};

/**
 * CLI interface
 */
const main = async () => {
  const args = process.argv.slice(2);
  
  const options = {
    removeMigrations: !args.includes('--keep-migrations'),
    removeSeeders: !args.includes('--keep-seeders'),
    removeDevFiles: !args.includes('--keep-dev-files'),
    removeTestFiles: !args.includes('--keep-test-files'),
    removeDocs: args.includes('--remove-docs'),
    removeScripts: !args.includes('--keep-scripts'),
    optimizePackage: !args.includes('--keep-package-json')
  };
  
  try {
    const summary = await runCleanup(options);
    logger.info('🎉 Production cleanup completed successfully');
    console.log('\n📊 Cleanup Summary:');
    console.log(`   Total items processed: ${summary.totalItems}`);
    console.log(`   Items removed: ${summary.removedItems}`);
    console.log(`   Items skipped: ${summary.skippedItems}`);
    process.exit(0);
  } catch (error) {
    logger.error('💥 Production cleanup failed:', error);
    process.exit(1);
  }
};

// Export for use in other scripts
module.exports = {
  runCleanup,
  CLEANUP_ITEMS
};

// Run if called directly
if (require.main === module) {
  main();
}
