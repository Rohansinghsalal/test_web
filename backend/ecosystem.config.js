/**
 * PM2 Ecosystem Configuration for Production Deployment
 * Supports multiple environments and database types
 */

module.exports = {
  apps: [
    {
      name: 'indikriti-backend',
      script: 'server.js',
      instances: process.env.PM2_INSTANCES || 1,
      exec_mode: 'cluster',
      
      // Environment variables
      env: {
        NODE_ENV: 'development',
        PORT: 5001,
        DB_DIALECT: 'mysql',
        DB_HOST: 'localhost',
        DB_PORT: 3306,
        DB_NAME: 'admin',
        DB_USER: 'root',
        DB_LOGGING: 'true'
      },
      
      // Production environment
      env_production: {
        NODE_ENV: 'production',
        PORT: process.env.PORT || 5001,
        
        // Database configuration (auto-detected)
        DB_DIALECT: process.env.DB_DIALECT,
        DB_HOST: process.env.DB_HOST,
        DB_PORT: process.env.DB_PORT,
        DB_NAME: process.env.DB_NAME,
        DB_USER: process.env.DB_USER,
        DB_PASSWORD: process.env.DB_PASSWORD,
        DATABASE_URL: process.env.DATABASE_URL,
        
        // PostgreSQL specific (if needed)
        PGHOST: process.env.PGHOST,
        PGPORT: process.env.PGPORT,
        PGDATABASE: process.env.PGDATABASE,
        PGUSER: process.env.PGUSER,
        PGPASSWORD: process.env.PGPASSWORD,
        
        // Security
        JWT_SECRET: process.env.JWT_SECRET,
        JWT_REFRESH_SECRET: process.env.JWT_REFRESH_SECRET,
        
        // Performance
        DB_POOL_MAX: process.env.DB_POOL_MAX || 20,
        DB_POOL_MIN: process.env.DB_POOL_MIN || 2,
        DB_SSL: process.env.DB_SSL || 'true',
        DB_LOGGING: 'false'
      },
      
      // Staging environment
      env_staging: {
        NODE_ENV: 'staging',
        PORT: process.env.PORT || 5001,
        DB_DIALECT: process.env.DB_DIALECT || 'mysql',
        DB_HOST: process.env.DB_HOST || 'localhost',
        DB_PORT: process.env.DB_PORT || 3306,
        DB_NAME: process.env.DB_NAME || 'admin_staging',
        DB_USER: process.env.DB_USER,
        DB_PASSWORD: process.env.DB_PASSWORD,
        DB_LOGGING: 'false'
      },
      
      // PM2 configuration
      watch: false,
      ignore_watch: ['node_modules', 'storage/logs', 'storage/uploads'],
      
      // Logging
      log_file: './storage/logs/pm2-combined.log',
      out_file: './storage/logs/pm2-out.log',
      error_file: './storage/logs/pm2-error.log',
      log_date_format: 'YYYY-MM-DD HH:mm:ss Z',
      
      // Process management
      max_memory_restart: '500M',
      restart_delay: 4000,
      max_restarts: 10,
      min_uptime: '10s',
      
      // Health monitoring
      health_check_grace_period: 3000,
      health_check_fatal_exceptions: true,
      
      // Advanced options
      node_args: '--max-old-space-size=512',
      
      // Graceful shutdown
      kill_timeout: 5000,
      listen_timeout: 3000,
      
      // Auto restart conditions
      autorestart: true,
      
      // Cron restart (optional - restart daily at 3 AM)
      cron_restart: process.env.PM2_CRON_RESTART || null,
      
      // Merge logs
      merge_logs: true,
      
      // Time zone
      time: true
    }
  ],
  
  // Deployment configuration
  deploy: {
    production: {
      user: process.env.DEPLOY_USER || 'deploy',
      host: process.env.DEPLOY_HOST,
      ref: 'origin/main',
      repo: process.env.DEPLOY_REPO,
      path: process.env.DEPLOY_PATH || '/var/www/indikriti-backend',
      
      // Pre-deploy commands
      'pre-deploy-local': 'echo "Starting deployment..."',
      
      // Post-deploy commands
      'post-deploy': [
        'npm install --production',
        'npm run seed:production',
        'pm2 reload ecosystem.config.js --env production',
        'pm2 save'
      ].join(' && '),
      
      // Pre-setup commands
      'pre-setup': 'echo "Setting up production environment..."',
      
      // Post-setup commands  
      'post-setup': [
        'npm install --production',
        'npm run db:setup',
        'pm2 start ecosystem.config.js --env production',
        'pm2 save',
        'pm2 startup'
      ].join(' && ')
    },
    
    staging: {
      user: process.env.STAGING_USER || 'deploy',
      host: process.env.STAGING_HOST,
      ref: 'origin/develop',
      repo: process.env.DEPLOY_REPO,
      path: process.env.STAGING_PATH || '/var/www/indikriti-backend-staging',
      
      'post-deploy': [
        'npm install',
        'npm run seed:production',
        'pm2 reload ecosystem.config.js --env staging'
      ].join(' && ')
    }
  }
};
