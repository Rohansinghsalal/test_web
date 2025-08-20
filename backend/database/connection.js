/**
 * Enhanced Database Connection
 * Handles database connections using Sequelize with multi-database support
 */
const { Sequelize } = require('sequelize');
const config = require('../config/database');

// Create Sequelize instance with enhanced configuration
let sequelize;

try {
  // Check if DATABASE_URL is provided (common in cloud deployments)
  if (process.env.DATABASE_URL) {
    console.log('🔗 Using DATABASE_URL for connection');
    sequelize = new Sequelize(process.env.DATABASE_URL, {
      dialect: config.dialect,
      logging: config.logging,
      pool: config.pool,
      define: config.define,
      dialectOptions: {
        ...config.dialectOptions,
        // Handle SSL for cloud databases
        ...(process.env.NODE_ENV === 'production' && {
          ssl: {
            require: true,
            rejectUnauthorized: false
          }
        })
      }
    });
  } else {
    // Use individual connection parameters
    sequelize = new Sequelize(
      config.database,
      config.username,
      config.password,
      {
        host: config.host,
        port: config.port,
        dialect: config.dialect,
        logging: config.logging,
        pool: config.pool,
        define: config.define,
        dialectOptions: config.dialectOptions,
        retry: config.retry
      }
    );
  }

  console.log('✅ Database connection instance created successfully');
} catch (error) {
  console.error('❌ Failed to create database connection:', error);
  throw error;
}

// Enhanced test connection function with retry logic
const testConnection = async (retries = 3) => {
  for (let attempt = 1; attempt <= retries; attempt++) {
    try {
      await sequelize.authenticate();
      console.log(`✅ Database connection established successfully (${config.dialect})`);

      // Test a simple query to ensure full connectivity
      const [results] = await sequelize.query('SELECT 1 as test');
      if (results && results.length > 0) {
        console.log('✅ Database query test passed');
        return true;
      }
    } catch (error) {
      console.error(`❌ Database connection attempt ${attempt}/${retries} failed:`, error.message);

      if (attempt === retries) {
        console.error('💥 All database connection attempts failed');
        console.error('🔧 Troubleshooting tips:');
        console.error(`   - Check if ${config.dialect} server is running`);
        console.error(`   - Verify connection details: ${config.host}:${config.port}`);
        console.error(`   - Ensure database '${config.database}' exists`);
        console.error(`   - Check user '${config.username}' has proper permissions`);
        return false;
      }

      // Wait before retry
      await new Promise(resolve => setTimeout(resolve, 2000 * attempt));
    }
  }
  return false;
};

// Query function for raw SQL queries (temporary fix)
const query = async (sql, params = []) => {
  try {
    // For SELECT queries, use SELECT type and return results directly
    const sqlLower = sql.toLowerCase().trim();

    if (sqlLower.startsWith('select')) {
      const results = await sequelize.query(sql, {
        replacements: params,
        type: Sequelize.QueryTypes.SELECT
      });
      return results;
    } else if (sqlLower.startsWith('insert')) {
      // For INSERT queries, return metadata with insertId
      const [results] = await sequelize.query(sql, {
        replacements: params,
        type: Sequelize.QueryTypes.INSERT
      });
      return { insertId: results };
    } else {
      // For other non-SELECT queries, use RAW type
      const [results, metadata] = await sequelize.query(sql, {
        replacements: params,
        type: Sequelize.QueryTypes.RAW
      });
      return results;
    }
  } catch (error) {
    console.error('Query error:', error);
    throw error;
  }
};

module.exports = {
  sequelize,
  testConnection,
  Sequelize,
  query
};