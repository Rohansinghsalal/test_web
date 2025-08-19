#!/bin/bash

# Indikriti Production Deployment Script
# This script builds and deploys the Indikriti application for production

set -e  # Exit on any error

echo "🚀 Starting Indikriti Production Deployment..."

# Configuration
FRONTEND_DIR="indikriti_website"
BACKEND_DIR="backend"
DIST_DIR="dist"
LOGS_DIR="logs"

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Function to print colored output
print_status() {
    echo -e "${BLUE}[INFO]${NC} $1"
}

print_success() {
    echo -e "${GREEN}[SUCCESS]${NC} $1"
}

print_warning() {
    echo -e "${YELLOW}[WARNING]${NC} $1"
}

print_error() {
    echo -e "${RED}[ERROR]${NC} $1"
}

# Check if required directories exist
check_directories() {
    print_status "Checking project structure..."
    
    if [ ! -d "$FRONTEND_DIR" ]; then
        print_error "Frontend directory '$FRONTEND_DIR' not found!"
        exit 1
    fi
    
    if [ ! -d "$BACKEND_DIR" ]; then
        print_error "Backend directory '$BACKEND_DIR' not found!"
        exit 1
    fi
    
    print_success "Project structure verified"
}

# Install dependencies
install_dependencies() {
    print_status "Installing production dependencies..."
    
    # Install proxy server dependencies
    if [ -f "production-package.json" ]; then
        cp production-package.json package.json
        npm install --production
        print_success "Proxy server dependencies installed"
    fi
    
    # Install frontend dependencies
    print_status "Installing frontend dependencies..."
    cd "$FRONTEND_DIR"
    npm install
    cd ..
    print_success "Frontend dependencies installed"
    
    # Install backend dependencies
    print_status "Installing backend dependencies..."
    cd "$BACKEND_DIR"
    npm install --production
    cd ..
    print_success "Backend dependencies installed"
}

# Build frontend
build_frontend() {
    print_status "Building frontend for production..."
    
    cd "$FRONTEND_DIR"
    
    # Create production environment file if it doesn't exist
    if [ ! -f ".env.production" ]; then
        print_warning ".env.production not found, creating default..."
        echo "VITE_API_URL=/api/v1" > .env.production
    fi
    
    # Build the frontend
    npm run build
    
    if [ ! -d "dist" ]; then
        print_error "Frontend build failed - dist directory not created"
        exit 1
    fi
    
    cd ..
    
    # Copy built files to root dist directory
    if [ -d "$DIST_DIR" ]; then
        rm -rf "$DIST_DIR"
    fi
    
    cp -r "$FRONTEND_DIR/dist" "$DIST_DIR"
    print_success "Frontend built and copied to $DIST_DIR"
}

# Setup backend
setup_backend() {
    print_status "Setting up backend for production..."
    
    cd "$BACKEND_DIR"
    
    # Create production environment file if it doesn't exist
    if [ ! -f ".env" ]; then
        if [ -f ".env.production" ]; then
            print_status "Copying .env.production to .env"
            cp .env.production .env
        else
            print_warning "No .env file found. Please create one based on .env.production"
        fi
    fi
    
    cd ..
    print_success "Backend setup completed"
}

# Create logs directory
setup_logs() {
    print_status "Setting up logs directory..."
    
    if [ ! -d "$LOGS_DIR" ]; then
        mkdir -p "$LOGS_DIR"
        print_success "Logs directory created"
    else
        print_status "Logs directory already exists"
    fi
}

# Create systemd service file (optional)
create_service_file() {
    print_status "Creating systemd service file..."
    
    cat > indikriti.service << EOF
[Unit]
Description=Indikriti E-commerce Application
After=network.target

[Service]
Type=simple
User=www-data
WorkingDirectory=$(pwd)
ExecStart=/usr/bin/node proxy-server.js
Restart=on-failure
RestartSec=10
Environment=NODE_ENV=production

[Install]
WantedBy=multi-user.target
EOF
    
    print_success "Service file created: indikriti.service"
    print_status "To install: sudo cp indikriti.service /etc/systemd/system/"
    print_status "To enable: sudo systemctl enable indikriti"
    print_status "To start: sudo systemctl start indikriti"
}

# Main deployment function
main() {
    print_status "Starting deployment process..."
    
    check_directories
    install_dependencies
    build_frontend
    setup_backend
    setup_logs
    create_service_file
    
    print_success "🎉 Deployment completed successfully!"
    print_status "To start the application:"
    print_status "  npm start"
    print_status ""
    print_status "To start in production mode:"
    print_status "  NODE_ENV=production node proxy-server.js"
    print_status ""
    print_status "Application will be available at: http://localhost"
    print_status "API will be available at: http://localhost/api/v1"
    print_status "Health check: http://localhost/health"
}

# Run main function
main "$@"
