# Backend Production Deployment Guide

## Overview

This guide provides step-by-step instructions for deploying the Indikriti backend application to production with support for multiple database types (MySQL/PostgreSQL) and optimized configuration.

## 🚀 Quick Start

### 1. Pre-deployment Preparation

```bash
# Clone the repository
git clone <your-repo-url>
cd backend

# Install dependencies (including PostgreSQL support)
npm install

# Run production cleanup (removes unused files)
node scripts/production-cleanup.js

# Test database connection
npm run db:test
```

### 2. Environment Configuration

```bash
# Copy production environment template
cp .env.production.example .env.production

# Edit with your actual values
nano .env.production
```

### 3. Database Setup

The application automatically detects and supports both MySQL and PostgreSQL:

#### Option A: Using DATABASE_URL (Recommended for Cloud)
```bash
# PostgreSQL
export DATABASE_URL="postgresql://username:password@host:port/database"

# MySQL
export DATABASE_URL="mysql://username:password@host:port/database"
```

#### Option B: Using Individual Parameters
```bash
# For PostgreSQL
export DB_DIALECT=postgres
export DB_HOST=localhost
export DB_PORT=5432
export DB_NAME=admin
export DB_USER=postgres
export DB_PASSWORD=your_password

# For MySQL
export DB_DIALECT=mysql
export DB_HOST=localhost
export DB_PORT=3306
export DB_NAME=admin
export DB_USER=root
export DB_PASSWORD=your_password
```

### 4. Production Deployment

```bash
# Seed essential data only
npm run seed:essential

# Start with PM2
npm run pm2:start

# Or start directly
npm run start:prod
```

## 📋 Detailed Configuration

### Database Auto-Detection

The enhanced database configuration automatically detects the database type based on:

1. **DATABASE_URL** format (postgres:// or mysql://)
2. **DB_DIALECT** environment variable
3. **PostgreSQL-specific** environment variables (PGHOST, PGUSER, etc.)
4. **Defaults to MySQL** if none detected

### Environment Variables

#### Required Variables
```bash
NODE_ENV=production
JWT_SECRET=your_super_secure_jwt_secret_minimum_64_characters
DB_HOST=your_database_host
DB_NAME=your_database_name
DB_USER=your_database_user
DB_PASSWORD=your_database_password
```

#### Optional Variables
```bash
# Database
DB_DIALECT=mysql|postgres
DB_PORT=3306|5432
DB_SSL=true|false
DB_POOL_MAX=20
DB_POOL_MIN=2

# Security
JWT_EXPIRES_IN=7d
JWT_REFRESH_SECRET=your_refresh_secret

# CORS
PRODUCTION_DOMAIN=your-domain.com
ADDITIONAL_DOMAINS=www.your-domain.com,api.your-domain.com

# Performance
RATE_LIMIT_MAX_REQUESTS=100
RATE_LIMIT_WINDOW_MS=900000
```

## 🗂️ File Cleanup

### What Gets Removed in Production

The cleanup script removes:

✅ **Unused Migration Files** (22 files)
- All migration files since we use ORM models directly

✅ **Unused Seeder Files** (8 files)  
- Development-only seeders

✅ **Development Files** (13 files)
- Debug scripts, development servers, temporary fixes

✅ **Test Files** (7 files)
- All test files and test utilities

✅ **Script Files** (2 files)
- Development utility scripts

### What Gets Kept

❌ **Essential Seeders**
- `001_create_default_admin.js` - Creates super admin account
- `021_payment_methods_seeder.js` - Essential payment methods
- `023_comprehensive_products_seeder.js` - Sample products

❌ **Core Application Files**
- All models, controllers, routes, middleware
- Configuration files
- Production utilities

### Manual Cleanup Options

```bash
# Keep specific file types
node scripts/production-cleanup.js --keep-migrations --keep-docs

# Remove documentation too
node scripts/production-cleanup.js --remove-docs

# Keep everything (dry run)
node scripts/production-cleanup.js --keep-migrations --keep-seeders --keep-dev-files --keep-test-files --keep-scripts
```

## 🔧 Production Scripts

### Available NPM Scripts

```bash
# Production start
npm run start:prod

# Database operations
npm run db:test              # Test database connection
npm run seed:essential       # Seed only essential data
npm run seed:production      # Seed production-safe data

# PM2 operations
npm run pm2:start           # Start with PM2
npm run pm2:stop            # Stop PM2 processes
npm run pm2:restart         # Restart PM2 processes
npm run pm2:logs            # View PM2 logs

# Deployment
npm run deploy:check        # Pre-deployment checks
```

## 🐳 Docker Deployment (Optional)

### Dockerfile
```dockerfile
FROM node:18-alpine

WORKDIR /app

# Copy package files
COPY package*.json ./

# Install production dependencies
RUN npm ci --only=production

# Copy application code
COPY . .

# Run cleanup
RUN node scripts/production-cleanup.js

# Create non-root user
RUN addgroup -g 1001 -S nodejs
RUN adduser -S nodejs -u 1001

# Change ownership
RUN chown -R nodejs:nodejs /app
USER nodejs

# Expose port
EXPOSE 5001

# Health check
HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --retries=3 \
  CMD node -e "require('./database/connection').testConnection().then(r => process.exit(r ? 0 : 1))"

# Start application
CMD ["npm", "run", "start:prod"]
```

### Docker Compose
```yaml
version: '3.8'

services:
  backend:
    build: .
    ports:
      - "5001:5001"
    environment:
      - NODE_ENV=production
      - DATABASE_URL=postgresql://user:pass@db:5432/admin
    depends_on:
      - db
    restart: unless-stopped

  db:
    image: postgres:15-alpine
    environment:
      - POSTGRES_DB=admin
      - POSTGRES_USER=admin
      - POSTGRES_PASSWORD=secure_password
    volumes:
      - postgres_data:/var/lib/postgresql/data
    restart: unless-stopped

volumes:
  postgres_data:
```

## 🔍 Troubleshooting

### Database Connection Issues

1. **Check database server status**
```bash
# MySQL
systemctl status mysql

# PostgreSQL  
systemctl status postgresql
```

2. **Test connection manually**
```bash
npm run db:test
```

3. **Check logs**
```bash
npm run pm2:logs
# or
tail -f storage/logs/app.log
```

### Common Issues

#### Issue: "jwt malformed" errors
**Solution**: Ensure JWT_SECRET is set and is at least 64 characters long

#### Issue: Database connection timeout
**Solution**: Check firewall settings and database server configuration

#### Issue: Permission denied errors
**Solution**: Ensure database user has proper permissions

#### Issue: SSL connection errors
**Solution**: Set `DB_SSL=false` for local development or configure proper SSL certificates

## 📊 Monitoring

### Health Checks
```bash
# Application health
curl http://localhost:5001/api/v1/health

# Database health
npm run db:test
```

### Log Files
- Application logs: `storage/logs/app.log`
- PM2 logs: `storage/logs/pm2-*.log`
- Error logs: `storage/logs/pm2-error.log`

### Performance Monitoring
- Use PM2 monitoring: `pm2 monit`
- Check memory usage: `pm2 list`
- View detailed metrics: `pm2 show indikriti-backend`

## 🔐 Security Checklist

- [ ] Strong JWT secrets (64+ characters)
- [ ] Database SSL enabled in production
- [ ] Environment variables secured
- [ ] CORS properly configured
- [ ] Rate limiting enabled
- [ ] File upload restrictions in place
- [ ] Regular security updates applied

## 📈 Performance Optimization

- [ ] Database connection pooling configured
- [ ] PM2 cluster mode enabled
- [ ] Compression middleware active
- [ ] Static file caching implemented
- [ ] Database indexes optimized
- [ ] Log rotation configured

## 🚀 Deployment Automation

For automated deployments, use the PM2 ecosystem configuration:

```bash
# Deploy to production
pm2 deploy production

# Deploy to staging
pm2 deploy staging
```

This guide ensures a robust, scalable, and secure production deployment of your Indikriti backend application.
