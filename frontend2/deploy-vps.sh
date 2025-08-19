#!/bin/bash

# VPS Deployment Script for Frontend2

echo "🚀 Starting VPS deployment..."

# Copy VPS environment file
echo "📝 Setting up VPS environment..."
cp .env.vps .env.production

# Install dependencies
echo "📦 Installing dependencies..."
npm install

# Build for production
echo "🔨 Building for production..."
npm run build

# Create deployment package
echo "📦 Creating deployment package..."
tar -czf frontend2-dist.tar.gz dist/

echo "✅ Build complete! Upload frontend2-dist.tar.gz to your VPS"
echo ""
echo "📋 VPS Setup Instructions:"
echo "1. Upload frontend2-dist.tar.gz to your VPS"
echo "2. Extract: tar -xzf frontend2-dist.tar.gz"
echo "3. Configure Nginx to serve the dist/ folder"
echo "4. Ensure Nginx proxies /api and /socket.io to your backend"
echo ""
echo "🔧 Nginx configuration should include:"
echo "   location /api/ { proxy_pass http://localhost:5001/api/; }"
echo "   location /socket.io/ { proxy_pass http://localhost:5001/socket.io/; }"
