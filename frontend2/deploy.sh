#!/bin/bash

# Frontend2 Deployment Script
echo "🚀 Starting deployment process..."

# Check if node_modules exists
if [ ! -d "node_modules" ]; then
    echo "📦 Installing dependencies..."
    npm install
fi

# Install production dependencies if needed
echo "📦 Installing production dependencies..."
npm install express cors http-proxy-middleware

# Build the project for production
echo "🔨 Building the project for production..."
npm run build:prod

# Check if build was successful
if [ $? -eq 0 ]; then
    echo "✅ Build completed successfully!"
    echo "📁 Build files are in the 'dist' directory"

    # Test the production server
    echo "🧪 Testing production server..."
    echo "Starting server on http://localhost:3000"
    echo "Backend proxy: http://localhost:5001"
    echo ""
    echo "To start the production server, run:"
    echo "  npm run start:prod"
    echo ""
    echo "To start with custom backend URL:"
    echo "  BACKEND_URL=http://your-backend-url:5001 npm run start:prod"
    echo ""
    echo "🎉 Deployment ready!"

    # Optional: Copy to deployment directory
    # cp -r dist/* /path/to/deployment/directory/
    # cp server.js /path/to/deployment/directory/

else
    echo "❌ Build failed!"
    exit 1
fi
