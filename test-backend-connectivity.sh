#!/bin/bash

# Backend Connectivity Test Script
# Tests all aspects of backend connectivity for Indikriti production

echo "🔍 Backend Connectivity Test Script"
echo "==================================="
echo "Testing backend connectivity for indikriti.com"
echo ""

# Configuration
DOMAIN="indikriti.com"
BACKEND_PORT="5001"
TIMEOUT="10"

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Test results
TESTS_PASSED=0
TESTS_FAILED=0

# Function to print test results
print_result() {
    if [ $1 -eq 0 ]; then
        echo -e "${GREEN}✅ PASS${NC}: $2"
        ((TESTS_PASSED++))
    else
        echo -e "${RED}❌ FAIL${NC}: $2"
        ((TESTS_FAILED++))
    fi
}

# Function to print info
print_info() {
    echo -e "${BLUE}ℹ️  INFO${NC}: $1"
}

# Function to print warning
print_warning() {
    echo -e "${YELLOW}⚠️  WARN${NC}: $1"
}

echo "🖥️  Test 1: Local Backend Server Status"
echo "--------------------------------------"

# Test if backend is running locally
print_info "Testing local backend server on port $BACKEND_PORT..."
if curl -s --connect-timeout $TIMEOUT "http://localhost:$BACKEND_PORT" > /dev/null; then
    print_result 0 "Backend server is running locally"
    
    # Get backend response
    BACKEND_RESPONSE=$(curl -s --connect-timeout $TIMEOUT "http://localhost:$BACKEND_PORT")
    echo "   Response: $BACKEND_RESPONSE"
else
    print_result 1 "Backend server is NOT running locally"
    print_warning "Start the backend server: cd /path/to/backend && npm start"
fi

# Test backend API endpoint
print_info "Testing local backend API endpoint..."
if curl -s --connect-timeout $TIMEOUT "http://localhost:$BACKEND_PORT/api/v1" > /dev/null; then
    print_result 0 "Backend API endpoint is accessible"
else
    print_result 1 "Backend API endpoint is not accessible"
fi

echo ""
echo "🌐 Test 2: Production Domain Connectivity"
echo "-----------------------------------------"

# Test basic domain connectivity
print_info "Testing basic domain connectivity..."
if curl -s --connect-timeout $TIMEOUT "https://$DOMAIN" > /dev/null; then
    print_result 0 "Domain $DOMAIN is accessible"
else
    print_result 1 "Domain $DOMAIN is not accessible"
fi

# Test API proxy
print_info "Testing API proxy configuration..."
API_RESPONSE=$(curl -s -w "%{http_code}" --connect-timeout $TIMEOUT "https://$DOMAIN/api/v1" -o /dev/null)
if [ "$API_RESPONSE" = "200" ] || [ "$API_RESPONSE" = "404" ] || [ "$API_RESPONSE" = "401" ]; then
    print_result 0 "API proxy is configured (HTTP $API_RESPONSE)"
else
    print_result 1 "API proxy is not configured (HTTP $API_RESPONSE or timeout)"
    print_warning "Configure web server to proxy /api/ to http://localhost:$BACKEND_PORT/api/"
fi

# Test Socket.IO proxy
print_info "Testing Socket.IO proxy configuration..."
SOCKET_RESPONSE=$(curl -s -w "%{http_code}" --connect-timeout $TIMEOUT "https://$DOMAIN/socket.io/" -o /dev/null)
if [ "$SOCKET_RESPONSE" = "200" ] || [ "$SOCKET_RESPONSE" = "400" ]; then
    print_result 0 "Socket.IO proxy is configured (HTTP $SOCKET_RESPONSE)"
else
    print_result 1 "Socket.IO proxy is not configured (HTTP $SOCKET_RESPONSE or timeout)"
    print_warning "Configure web server to proxy /socket.io/ to http://localhost:$BACKEND_PORT/socket.io/"
fi

echo ""
echo "⚙️  Test 3: Server Process Analysis"
echo "----------------------------------"

# Check for Node.js processes
print_info "Checking for Node.js processes..."
NODE_PROCESSES=$(ps aux | grep node | grep -v grep | wc -l)
if [ "$NODE_PROCESSES" -gt 0 ]; then
    print_result 0 "Found $NODE_PROCESSES Node.js process(es)"
    ps aux | grep node | grep -v grep | head -5
else
    print_result 1 "No Node.js processes found"
    print_warning "Start the backend server process"
fi

# Check for processes on port 5001
print_info "Checking for processes on port $BACKEND_PORT..."
if netstat -tlnp 2>/dev/null | grep ":$BACKEND_PORT " > /dev/null; then
    print_result 0 "Process found listening on port $BACKEND_PORT"
    netstat -tlnp 2>/dev/null | grep ":$BACKEND_PORT "
else
    print_result 1 "No process listening on port $BACKEND_PORT"
fi

# Check for web server processes
print_info "Checking for web server processes..."
WEB_SERVER_PROCESSES=$(ps aux | grep -E "(nginx|apache|httpd)" | grep -v grep | wc -l)
if [ "$WEB_SERVER_PROCESSES" -gt 0 ]; then
    print_result 0 "Found $WEB_SERVER_PROCESSES web server process(es)"
    ps aux | grep -E "(nginx|apache|httpd)" | grep -v grep | head -3
else
    print_result 1 "No web server processes found"
    print_warning "Start your web server (nginx/apache)"
fi

echo ""
echo "🔧 Test 4: Configuration Analysis"
echo "---------------------------------"

# Check Nginx configuration
if command -v nginx > /dev/null; then
    print_info "Testing Nginx configuration..."
    if nginx -t 2>/dev/null; then
        print_result 0 "Nginx configuration is valid"
    else
        print_result 1 "Nginx configuration has errors"
        nginx -t
    fi
    
    # Check if site is enabled
    if [ -f "/etc/nginx/sites-enabled/$DOMAIN" ] || [ -f "/etc/nginx/sites-enabled/default" ]; then
        print_result 0 "Nginx site configuration found"
    else
        print_result 1 "Nginx site configuration not found"
        print_warning "Create nginx configuration for $DOMAIN"
    fi
else
    print_info "Nginx not found, checking Apache..."
    
    if command -v apache2ctl > /dev/null || command -v httpd > /dev/null; then
        print_info "Testing Apache configuration..."
        if apache2ctl configtest 2>/dev/null || httpd -t 2>/dev/null; then
            print_result 0 "Apache configuration is valid"
        else
            print_result 1 "Apache configuration has errors"
        fi
    else
        print_result 1 "No web server (nginx/apache) found"
    fi
fi

echo ""
echo "🔍 Test 5: Detailed API Testing"
echo "-------------------------------"

# Test specific API endpoints
API_ENDPOINTS=(
    "/"
    "/api/v1"
    "/api/v1/auth/me"
    "/socket.io/"
    "/socket.io/socket.io.js"
)

for endpoint in "${API_ENDPOINTS[@]}"; do
    print_info "Testing endpoint: $endpoint"
    
    # Test with curl and capture both status and response time
    RESPONSE=$(curl -s -w "%{http_code}|%{time_total}" --connect-timeout $TIMEOUT "https://$DOMAIN$endpoint" -o /dev/null)
    HTTP_CODE=$(echo $RESPONSE | cut -d'|' -f1)
    TIME_TOTAL=$(echo $RESPONSE | cut -d'|' -f2)
    
    if [ "$HTTP_CODE" = "000" ]; then
        print_result 1 "$endpoint - Connection failed (timeout/refused)"
    elif [ "$HTTP_CODE" = "200" ] || [ "$HTTP_CODE" = "400" ] || [ "$HTTP_CODE" = "401" ] || [ "$HTTP_CODE" = "404" ]; then
        print_result 0 "$endpoint - HTTP $HTTP_CODE (${TIME_TOTAL}s)"
    else
        print_result 1 "$endpoint - HTTP $HTTP_CODE (${TIME_TOTAL}s)"
    fi
done

echo ""
echo "📊 Test Summary"
echo "==============="
echo -e "${GREEN}Tests Passed: $TESTS_PASSED${NC}"
echo -e "${RED}Tests Failed: $TESTS_FAILED${NC}"

if [ $TESTS_FAILED -eq 0 ]; then
    echo -e "${GREEN}🎉 All tests passed! Backend connectivity is working.${NC}"
else
    echo -e "${RED}⚠️  Some tests failed. See recommendations below.${NC}"
fi

echo ""
echo "📋 Recommendations"
echo "=================="

if [ $TESTS_FAILED -gt 0 ]; then
    echo "1. If backend server is not running:"
    echo "   cd /path/to/backend"
    echo "   npm install"
    echo "   npm start"
    echo ""
    
    echo "2. If web server proxy is not configured:"
    echo "   - For Nginx: Use the provided nginx-production-config.conf"
    echo "   - For Apache: Use the provided apache-production-config.conf"
    echo ""
    
    echo "3. If processes are not running:"
    echo "   sudo systemctl start nginx    # or apache2"
    echo "   sudo systemctl enable nginx   # or apache2"
    echo ""
    
    echo "4. Test after fixes:"
    echo "   curl http://localhost:$BACKEND_PORT"
    echo "   curl https://$DOMAIN/api/v1"
    echo "   curl https://$DOMAIN/socket.io/"
fi

echo ""
echo "🔧 Quick Fix Commands"
echo "===================="
echo "# Start backend server"
echo "cd /path/to/backend && npm start &"
echo ""
echo "# Test backend directly"
echo "curl http://localhost:$BACKEND_PORT"
echo ""
echo "# Test production API"
echo "curl https://$DOMAIN/api/v1"
echo ""
echo "# Check logs"
echo "tail -f /var/log/nginx/error.log"
echo "# or"
echo "tail -f /var/log/apache2/error.log"
