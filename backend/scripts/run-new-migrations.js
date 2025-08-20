/**
 * Run New Migrations Script
 * Applies the new migrations for enhanced POS functionality
 */

const { sequelize } = require('../database/connection');
const logger = require('../utils/logger');

async function runMigrations() {
  try {
    logger.info('🔄 Starting migration process...');

    // Test database connection
    await sequelize.authenticate();
    logger.info('✅ Database connection established');

    // Import and run migrations
    const migration024 = require('../database/migrations/024_enhance_pos_transactions_for_delivery');
    const migration025 = require('../database/migrations/025_enhance_products_stock_control');

    // Run migration 024
    logger.info('🔄 Running migration 024: Enhance POS Transactions for Delivery...');
    await migration024.up(sequelize.getQueryInterface(), sequelize.Sequelize);
    logger.info('✅ Migration 024 completed successfully');

    // Run migration 025
    logger.info('🔄 Running migration 025: Enhance Products Stock Control...');
    await migration025.up(sequelize.getQueryInterface(), sequelize.Sequelize);
    logger.info('✅ Migration 025 completed successfully');

    logger.info('🎉 All migrations completed successfully!');

  } catch (error) {
    logger.error('❌ Migration failed:', error);
    throw error;
  }
}

// Run migrations if called directly
if (require.main === module) {
  runMigrations()
    .then(() => {
      logger.info('✅ Migration process completed');
      process.exit(0);
    })
    .catch((error) => {
      logger.error('💥 Migration process failed:', error);
      process.exit(1);
    });
}

module.exports = { runMigrations };
