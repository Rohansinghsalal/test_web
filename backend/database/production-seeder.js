/**
 * Production Database Seeder
 * Enhanced seeder with support for production and essential-only modes
 */
'use strict';

const path = require('path');
const fs = require('fs');
const { sequelize } = require('./connection');
const logger = require('../utils/logger');

// Define essential seeders for production (minimal required data)
const ESSENTIAL_SEEDERS = [
  '001_create_default_admin.js',
  '021_payment_methods_seeder.js'
];

// Define production-safe seeders (includes sample data)
const PRODUCTION_SEEDERS = [
  ...ESSENTIAL_SEEDERS,
  '023_comprehensive_products_seeder.js'
];

// Define all seeders (for development)
const ALL_SEEDERS = [
  ...PRODUCTION_SEEDERS,
  '022_admin_preseeded_categories.js'
];

/**
 * Get seeders based on mode
 */
const getSeederList = (mode) => {
  switch (mode) {
    case 'essential':
      return ESSENTIAL_SEEDERS;
    case 'production':
      return PRODUCTION_SEEDERS;
    case 'all':
    default:
      return ALL_SEEDERS;
  }
};

/**
 * Run seeders
 */
const runSeeders = async (mode = 'all') => {
  try {
    logger.info(`🌱 Starting database seeding (mode: ${mode})`);
    
    // Test database connection
    await sequelize.authenticate();
    logger.info('✅ Database connection established');
    
    const seedersToRun = getSeederList(mode);
    const seedersPath = path.join(__dirname, 'seeders');
    let successCount = 0;
    let skippedCount = 0;
    
    logger.info(`📋 Running ${seedersToRun.length} seeders...`);
    
    // Run each seeder in order
    for (const seederFile of seedersToRun) {
      try {
        logger.info(`🔄 Running seeder: ${seederFile}`);
        const seederPath = path.join(seedersPath, seederFile);
        
        if (!fs.existsSync(seederPath)) {
          logger.warn(`⚠️  Seeder file not found: ${seederFile}`);
          skippedCount++;
          continue;
        }
        
        const seeder = require(seederPath);
        
        // Run the seeder
        if (typeof seeder.up === 'function') {
          await seeder.up(sequelize.getQueryInterface(), sequelize.Sequelize);
          logger.info(`✅ Completed seeder: ${seederFile}`);
          successCount++;
        } else {
          logger.warn(`⚠️  Invalid seeder format: ${seederFile}`);
          skippedCount++;
        }

      } catch (error) {
        logger.error(`❌ Failed to run seeder ${seederFile}:`, error.message);

        // Always continue with other seeders in development to avoid blocking
        // Only throw in strict mode (when explicitly requested)
        if (process.argv.includes('--strict')) {
          throw error;
        } else {
          logger.warn(`⚠️  Continuing with next seeder...`);
          skippedCount++;
          continue;
        }
      }
    }
    
    logger.info(`🎉 Seeding completed! Success: ${successCount}, Skipped: ${skippedCount}`);
    return { success: successCount, skipped: skippedCount };
    
  } catch (error) {
    logger.error('💥 Database seeding failed:', error);
    throw error;
  }
};

/**
 * CLI interface
 */
const main = async () => {
  const args = process.argv.slice(2);
  let mode = 'all';
  
  // Parse command line arguments
  if (args.includes('--essential-only')) {
    mode = 'essential';
  } else if (args.includes('--production')) {
    mode = 'production';
  } else if (args.includes('--all')) {
    mode = 'all';
  }
  
  try {
    await runSeeders(mode);
    logger.info('✅ Database seeding process completed successfully');
    process.exit(0);
  } catch (error) {
    logger.error('❌ Database seeding process failed:', error);
    process.exit(1);
  }
};

// Export for use in other scripts
module.exports = {
  runSeeders,
  ESSENTIAL_SEEDERS,
  PRODUCTION_SEEDERS,
  ALL_SEEDERS
};

// Run if called directly
if (require.main === module) {
  main();
}
