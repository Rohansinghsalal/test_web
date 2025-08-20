/**
 * Enhanced Database Configuration
 * Supports multiple database types with auto-detection and environment-based configuration
 */

require('dotenv').config();

// Database type detection and configuration
const detectDatabaseType = () => {
  // Check if specific database URL is provided
  if (process.env.DATABASE_URL) {
    if (process.env.DATABASE_URL.startsWith('postgres://') || process.env.DATABASE_URL.startsWith('postgresql://')) {
      return 'postgres';
    }
    if (process.env.DATABASE_URL.startsWith('mysql://')) {
      return 'mysql';
    }
  }

  // Check explicit dialect setting
  if (process.env.DB_DIALECT) {
    return process.env.DB_DIALECT.toLowerCase();
  }

  // Check for PostgreSQL-specific environment variables
  if (process.env.PGHOST || process.env.PGUSER || process.env.PGDATABASE) {
    return 'postgres';
  }

  // Default to MySQL
  return 'mysql';
};

// Get database configuration based on type
const getDatabaseConfig = () => {
  const dialect = detectDatabaseType();
  const isProduction = process.env.NODE_ENV === 'production';

  console.log('🔍 Database Detection:');
  console.log(`Environment: ${process.env.NODE_ENV || 'development'}`);
  console.log(`Detected Dialect: ${dialect}`);

  // Base configuration
  const baseConfig = {
    dialect,
    logging: isProduction ? false : (process.env.DB_LOGGING === 'true' ? console.log : false),
    define: {
      timestamps: true,
      underscored: true,
      createdAt: 'created_at',
      updatedAt: 'updated_at',
      charset: 'utf8mb4',
      collate: 'utf8mb4_unicode_ci'
    },
    pool: {
      max: parseInt(process.env.DB_POOL_MAX) || (isProduction ? 20 : 5),
      min: parseInt(process.env.DB_POOL_MIN) || 0,
      acquire: parseInt(process.env.DB_POOL_ACQUIRE) || 60000,
      idle: parseInt(process.env.DB_POOL_IDLE) || 10000
    },
    retry: {
      max: 3
    }
  };

  // Database-specific configuration
  if (dialect === 'postgres') {
    return {
      ...baseConfig,
      host: process.env.DB_HOST || process.env.PGHOST || 'localhost',
      port: parseInt(process.env.DB_PORT || process.env.PGPORT) || 5432,
      username: process.env.DB_USER || process.env.PGUSER || 'postgres',
      password: process.env.DB_PASSWORD || process.env.PGPASSWORD || '',
      database: process.env.DB_NAME || process.env.PGDATABASE || 'admin',
      dialectOptions: {
        ssl: isProduction && process.env.DB_SSL !== 'false' ? {
          require: true,
          rejectUnauthorized: false
        } : false,
        connectTimeout: 60000,
        ...(process.env.DB_SCHEMA && { searchPath: process.env.DB_SCHEMA })
      }
    };
  } else {
    // MySQL configuration
    return {
      ...baseConfig,
      host: process.env.DB_HOST || 'localhost',
      port: parseInt(process.env.DB_PORT) || 3306,
      username: process.env.DB_USER || 'root',
      password: process.env.DB_PASSWORD || '',
      database: process.env.DB_NAME || 'admin',
      dialectOptions: {
        charset: 'utf8mb4',
        collate: 'utf8mb4_unicode_ci',
        connectTimeout: 60000,
        acquireTimeout: 60000,
        timeout: 60000,
        ...(isProduction && process.env.DB_SSL !== 'false' && {
          ssl: {
            require: true,
            rejectUnauthorized: false
          }
        })
      }
    };
  }
};

const config = getDatabaseConfig();

// Log configuration (without sensitive data)
console.log('📊 Database Configuration:');
console.log(`Dialect: ${config.dialect}`);
console.log(`Host: ${config.host}`);
console.log(`Port: ${config.port}`);
console.log(`Database: ${config.database}`);
console.log(`Username: ${config.username}`);
console.log(`Password: ${config.password ? '******' : 'Not set'}`);
console.log(`Pool Max: ${config.pool.max}`);
console.log(`SSL: ${config.dialectOptions?.ssl ? 'Enabled' : 'Disabled'}`);

module.exports = config;