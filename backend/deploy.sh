#!/bin/bash

# Indikriti Backend Production Deployment Script
# This script automates the deployment process for production environments

set -e  # Exit on any error

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Configuration
APP_NAME="indikriti-backend"
NODE_VERSION="18"
BACKUP_DIR="./backups"
LOG_FILE="./storage/logs/deployment.log"

# Functions
log() {
    echo -e "${BLUE}[$(date +'%Y-%m-%d %H:%M:%S')]${NC} $1" | tee -a "$LOG_FILE"
}

success() {
    echo -e "${GREEN}✅ $1${NC}" | tee -a "$LOG_FILE"
}

warning() {
    echo -e "${YELLOW}⚠️  $1${NC}" | tee -a "$LOG_FILE"
}

error() {
    echo -e "${RED}❌ $1${NC}" | tee -a "$LOG_FILE"
    exit 1
}

# Check if running as root
check_user() {
    if [[ $EUID -eq 0 ]]; then
        warning "Running as root. Consider using a dedicated user for deployment."
    fi
}

# Check Node.js version
check_node() {
    log "Checking Node.js version..."
    
    if ! command -v node &> /dev/null; then
        error "Node.js is not installed. Please install Node.js $NODE_VERSION or higher."
    fi
    
    NODE_CURRENT=$(node -v | cut -d'v' -f2 | cut -d'.' -f1)
    if [[ $NODE_CURRENT -lt $NODE_VERSION ]]; then
        error "Node.js version $NODE_CURRENT is too old. Please upgrade to version $NODE_VERSION or higher."
    fi
    
    success "Node.js version $(node -v) is compatible"
}

# Check PM2
check_pm2() {
    log "Checking PM2..."
    
    if ! command -v pm2 &> /dev/null; then
        log "Installing PM2 globally..."
        npm install -g pm2
    fi
    
    success "PM2 is available"
}

# Create necessary directories
create_directories() {
    log "Creating necessary directories..."
    
    mkdir -p storage/logs
    mkdir -p storage/uploads
    mkdir -p "$BACKUP_DIR"
    
    success "Directories created"
}

# Install dependencies
install_dependencies() {
    log "Installing production dependencies..."
    
    # Remove node_modules and package-lock.json for clean install
    rm -rf node_modules package-lock.json
    
    # Install dependencies
    npm ci --only=production
    
    success "Dependencies installed"
}

# Run production cleanup
run_cleanup() {
    log "Running production cleanup..."
    
    if [[ -f "scripts/production-cleanup.js" ]]; then
        node scripts/production-cleanup.js
        success "Production cleanup completed"
    else
        warning "Production cleanup script not found, skipping..."
    fi
}

# Test database connection
test_database() {
    log "Testing database connection..."
    
    if npm run db:test; then
        success "Database connection successful"
    else
        error "Database connection failed. Please check your database configuration."
    fi
}

# Run database seeding
seed_database() {
    local seed_mode=${1:-"production"}
    
    log "Seeding database (mode: $seed_mode)..."
    
    case $seed_mode in
        "essential")
            npm run seed:essential
            ;;
        "production")
            npm run seed:production
            ;;
        *)
            npm run seed:production
            ;;
    esac
    
    success "Database seeding completed"
}

# Start application with PM2
start_application() {
    log "Starting application with PM2..."
    
    # Stop existing processes
    pm2 stop "$APP_NAME" 2>/dev/null || true
    pm2 delete "$APP_NAME" 2>/dev/null || true
    
    # Start new process
    if [[ -f "ecosystem.config.js" ]]; then
        pm2 start ecosystem.config.js --env production
    else
        pm2 start server.js --name "$APP_NAME" --env production
    fi
    
    # Save PM2 configuration
    pm2 save
    
    # Setup PM2 startup script
    pm2 startup
    
    success "Application started with PM2"
}

# Health check
health_check() {
    log "Performing health check..."
    
    sleep 5  # Wait for application to start
    
    local max_attempts=10
    local attempt=1
    
    while [[ $attempt -le $max_attempts ]]; do
        if curl -f http://localhost:5001/api/v1/health &>/dev/null; then
            success "Health check passed"
            return 0
        fi
        
        log "Health check attempt $attempt/$max_attempts failed, retrying..."
        sleep 3
        ((attempt++))
    done
    
    error "Health check failed after $max_attempts attempts"
}

# Backup current deployment
backup_deployment() {
    if [[ -d "node_modules" ]]; then
        log "Creating backup of current deployment..."
        
        local backup_name="backup-$(date +'%Y%m%d-%H%M%S')"
        local backup_path="$BACKUP_DIR/$backup_name"
        
        mkdir -p "$backup_path"
        
        # Backup important files
        cp -r package*.json "$backup_path/" 2>/dev/null || true
        cp -r .env* "$backup_path/" 2>/dev/null || true
        cp -r ecosystem.config.js "$backup_path/" 2>/dev/null || true
        
        success "Backup created at $backup_path"
    fi
}

# Main deployment function
deploy() {
    local seed_mode=${1:-"production"}
    
    log "🚀 Starting deployment of $APP_NAME..."
    
    # Pre-deployment checks
    check_user
    check_node
    check_pm2
    
    # Create backup
    backup_deployment
    
    # Setup environment
    create_directories
    
    # Install and configure
    install_dependencies
    run_cleanup
    
    # Database operations
    test_database
    seed_database "$seed_mode"
    
    # Start application
    start_application
    
    # Verify deployment
    health_check
    
    success "🎉 Deployment completed successfully!"
    
    # Show status
    log "Application status:"
    pm2 list
    
    log "📋 Next steps:"
    log "  - Monitor logs: pm2 logs $APP_NAME"
    log "  - Check status: pm2 status"
    log "  - View metrics: pm2 monit"
    log "  - Application URL: http://localhost:5001"
}

# Rollback function
rollback() {
    log "🔄 Rolling back deployment..."
    
    # Stop current application
    pm2 stop "$APP_NAME" 2>/dev/null || true
    
    # Find latest backup
    local latest_backup=$(ls -t "$BACKUP_DIR" | head -n1)
    
    if [[ -n "$latest_backup" ]]; then
        log "Restoring from backup: $latest_backup"
        
        # Restore files
        cp -r "$BACKUP_DIR/$latest_backup/"* . 2>/dev/null || true
        
        # Reinstall dependencies
        npm ci --only=production
        
        # Restart application
        pm2 restart "$APP_NAME"
        
        success "Rollback completed"
    else
        error "No backup found for rollback"
    fi
}

# Show usage
usage() {
    echo "Usage: $0 [COMMAND] [OPTIONS]"
    echo ""
    echo "Commands:"
    echo "  deploy [essential|production]  Deploy the application (default: production)"
    echo "  rollback                       Rollback to previous deployment"
    echo "  status                         Show application status"
    echo "  logs                           Show application logs"
    echo "  stop                           Stop the application"
    echo "  restart                        Restart the application"
    echo ""
    echo "Examples:"
    echo "  $0 deploy                      # Deploy with production seeding"
    echo "  $0 deploy essential            # Deploy with essential seeding only"
    echo "  $0 rollback                    # Rollback to previous version"
    echo "  $0 status                      # Show PM2 status"
}

# Parse command line arguments
case "${1:-deploy}" in
    "deploy")
        deploy "${2:-production}"
        ;;
    "rollback")
        rollback
        ;;
    "status")
        pm2 list
        ;;
    "logs")
        pm2 logs "$APP_NAME"
        ;;
    "stop")
        pm2 stop "$APP_NAME"
        ;;
    "restart")
        pm2 restart "$APP_NAME"
        ;;
    "help"|"-h"|"--help")
        usage
        ;;
    *)
        error "Unknown command: $1"
        usage
        ;;
esac
