#!/bin/bash

# Production Server Fix Script for Indikriti
# This script fixes common server configuration issues

echo "🔧 Production Server Fix Script"
echo "==============================="
echo "Fixing server configuration for indikriti.com"
echo ""

# Configuration
DOMAIN="indikriti.com"
BACKEND_PORT="5001"
BACKEND_PATH="/var/www/indikriti-backend"  # Adjust this path
FRONTEND_PATH="/var/www/indikriti.com"     # Adjust this path

# Colors
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m'

print_step() {
    echo -e "${BLUE}📋 Step $1${NC}: $2"
}

print_success() {
    echo -e "${GREEN}✅ SUCCESS${NC}: $1"
}

print_error() {
    echo -e "${RED}❌ ERROR${NC}: $1"
}

print_warning() {
    echo -e "${YELLOW}⚠️  WARNING${NC}: $1"
}

# Check if running as root
if [ "$EUID" -ne 0 ]; then
    print_error "This script must be run as root (use sudo)"
    exit 1
fi

print_step "1" "Checking Backend Server Status"
echo "----------------------------------------"

# Check if backend directory exists
if [ ! -d "$BACKEND_PATH" ]; then
    print_warning "Backend directory not found at $BACKEND_PATH"
    echo "Please update BACKEND_PATH in this script to point to your backend directory"
    read -p "Enter the correct backend path: " BACKEND_PATH
fi

# Check if backend server is running
if pgrep -f "node.*server.js\|npm.*start" > /dev/null; then
    print_success "Backend server process found"
else
    print_warning "Backend server is not running"
    
    if [ -d "$BACKEND_PATH" ]; then
        print_step "1a" "Starting Backend Server"
        cd "$BACKEND_PATH"
        
        # Install dependencies if needed
        if [ ! -d "node_modules" ]; then
            echo "Installing backend dependencies..."
            npm install
        fi
        
        # Start the server
        echo "Starting backend server..."
        nohup npm start > /var/log/indikriti-backend.log 2>&1 &
        sleep 5
        
        # Check if it started successfully
        if curl -s --connect-timeout 5 "http://localhost:$BACKEND_PORT" > /dev/null; then
            print_success "Backend server started successfully"
        else
            print_error "Failed to start backend server"
            echo "Check logs: tail -f /var/log/indikriti-backend.log"
        fi
    else
        print_error "Backend directory not found. Please deploy the backend first."
    fi
fi

echo ""
print_step "2" "Checking Web Server Configuration"
echo "-------------------------------------------"

# Detect web server
if command -v nginx > /dev/null; then
    WEB_SERVER="nginx"
    CONFIG_PATH="/etc/nginx/sites-available/$DOMAIN"
    ENABLED_PATH="/etc/nginx/sites-enabled/$DOMAIN"
elif command -v apache2 > /dev/null || command -v httpd > /dev/null; then
    WEB_SERVER="apache"
    CONFIG_PATH="/etc/apache2/sites-available/$DOMAIN.conf"
    ENABLED_PATH="/etc/apache2/sites-enabled/$DOMAIN.conf"
else
    print_error "No web server (nginx/apache) found"
    exit 1
fi

print_success "Detected web server: $WEB_SERVER"

# Check if configuration exists
if [ ! -f "$CONFIG_PATH" ]; then
    print_warning "Web server configuration not found"
    print_step "2a" "Creating Web Server Configuration"
    
    if [ "$WEB_SERVER" = "nginx" ]; then
        # Create Nginx configuration
        cat > "$CONFIG_PATH" << 'EOF'
server {
    listen 80;
    server_name indikriti.com www.indikriti.com;
    return 301 https://$server_name$request_uri;
}

server {
    listen 443 ssl http2;
    server_name indikriti.com www.indikriti.com;
    
    # SSL Configuration (update paths)
    ssl_certificate /etc/ssl/certs/indikriti.com.crt;
    ssl_certificate_key /etc/ssl/private/indikriti.com.key;
    
    root /var/www/indikriti.com;
    index index.html;
    
    # Main website
    location / {
        try_files $uri $uri/ /index.html;
    }
    
    # Admin panel
    location /admin {
        alias /var/www/indikriti.com/admin;
        try_files $uri $uri/ /admin/index.html;
    }
    
    # API Proxy - CRITICAL
    location /api/ {
        proxy_pass http://localhost:5001/api/;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_cache_bypass $http_upgrade;
        
        # CORS headers
        add_header Access-Control-Allow-Origin "https://indikriti.com" always;
        add_header Access-Control-Allow-Methods "GET, POST, PUT, DELETE, OPTIONS" always;
        add_header Access-Control-Allow-Headers "Content-Type, Authorization, X-Requested-With" always;
        add_header Access-Control-Allow-Credentials "true" always;
    }
    
    # Socket.IO Proxy - CRITICAL
    location /socket.io/ {
        proxy_pass http://localhost:5001/socket.io/;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection "upgrade";
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_cache_bypass $http_upgrade;
    }
}
EOF
        
        # Enable the site
        ln -sf "$CONFIG_PATH" "$ENABLED_PATH"
        
        # Test configuration
        if nginx -t; then
            print_success "Nginx configuration created and is valid"
            systemctl reload nginx
        else
            print_error "Nginx configuration has errors"
            nginx -t
        fi
        
    elif [ "$WEB_SERVER" = "apache" ]; then
        # Create Apache configuration
        cat > "$CONFIG_PATH" << 'EOF'
<VirtualHost *:80>
    ServerName indikriti.com
    ServerAlias www.indikriti.com
    Redirect permanent / https://indikriti.com/
</VirtualHost>

<VirtualHost *:443>
    ServerName indikriti.com
    ServerAlias www.indikriti.com
    
    # SSL Configuration (update paths)
    SSLEngine on
    SSLCertificateFile /etc/ssl/certs/indikriti.com.crt
    SSLCertificateKeyFile /etc/ssl/private/indikriti.com.key
    
    DocumentRoot /var/www/indikriti.com
    
    # Enable required modules
    LoadModule proxy_module modules/mod_proxy.so
    LoadModule proxy_http_module modules/mod_proxy_http.so
    LoadModule proxy_wstunnel_module modules/mod_proxy_wstunnel.so
    LoadModule rewrite_module modules/mod_rewrite.so
    LoadModule headers_module modules/mod_headers.so
    
    # API Proxy - CRITICAL
    <Location /api/>
        ProxyPass http://localhost:5001/api/
        ProxyPassReverse http://localhost:5001/api/
        Header always set Access-Control-Allow-Origin "https://indikriti.com"
        Header always set Access-Control-Allow-Methods "GET, POST, PUT, DELETE, OPTIONS"
        Header always set Access-Control-Allow-Headers "Content-Type, Authorization, X-Requested-With"
        Header always set Access-Control-Allow-Credentials "true"
    </Location>
    
    # Socket.IO Proxy - CRITICAL
    <Location /socket.io/>
        RewriteEngine On
        RewriteCond %{HTTP:Upgrade} websocket [NC]
        RewriteCond %{HTTP:Connection} upgrade [NC]
        RewriteRule ^/?(.*) "ws://localhost:5001/socket.io/$1" [P,L]
        
        ProxyPass http://localhost:5001/socket.io/
        ProxyPassReverse http://localhost:5001/socket.io/
    </Location>
</VirtualHost>
EOF
        
        # Enable the site
        a2ensite "$DOMAIN"
        
        # Enable required modules
        a2enmod proxy proxy_http proxy_wstunnel rewrite headers ssl
        
        # Test configuration
        if apache2ctl configtest; then
            print_success "Apache configuration created and is valid"
            systemctl reload apache2
        else
            print_error "Apache configuration has errors"
            apache2ctl configtest
        fi
    fi
else
    print_success "Web server configuration found"
fi

echo ""
print_step "3" "Testing Configuration"
echo "-------------------------------"

# Wait a moment for services to restart
sleep 3

# Test backend directly
echo "Testing backend server..."
if curl -s --connect-timeout 5 "http://localhost:$BACKEND_PORT" > /dev/null; then
    print_success "Backend server is accessible"
else
    print_error "Backend server is not accessible"
fi

# Test API proxy
echo "Testing API proxy..."
API_RESPONSE=$(curl -s -w "%{http_code}" --connect-timeout 10 "https://$DOMAIN/api/v1" -o /dev/null)
if [ "$API_RESPONSE" = "200" ] || [ "$API_RESPONSE" = "404" ] || [ "$API_RESPONSE" = "401" ]; then
    print_success "API proxy is working (HTTP $API_RESPONSE)"
else
    print_error "API proxy is not working (HTTP $API_RESPONSE)"
fi

# Test Socket.IO proxy
echo "Testing Socket.IO proxy..."
SOCKET_RESPONSE=$(curl -s -w "%{http_code}" --connect-timeout 10 "https://$DOMAIN/socket.io/" -o /dev/null)
if [ "$SOCKET_RESPONSE" = "200" ] || [ "$SOCKET_RESPONSE" = "400" ]; then
    print_success "Socket.IO proxy is working (HTTP $SOCKET_RESPONSE)"
else
    print_error "Socket.IO proxy is not working (HTTP $SOCKET_RESPONSE)"
fi

echo ""
print_step "4" "Final Verification"
echo "----------------------------"

echo "🔍 Running final connectivity tests..."
echo ""

# Test all critical endpoints
ENDPOINTS=(
    "https://$DOMAIN/"
    "https://$DOMAIN/admin"
    "https://$DOMAIN/api/v1"
    "https://$DOMAIN/socket.io/"
)

ALL_WORKING=true

for endpoint in "${ENDPOINTS[@]}"; do
    RESPONSE=$(curl -s -w "%{http_code}" --connect-timeout 10 "$endpoint" -o /dev/null)
    if [ "$RESPONSE" = "000" ]; then
        print_error "$endpoint - Connection failed"
        ALL_WORKING=false
    else
        print_success "$endpoint - HTTP $RESPONSE"
    fi
done

echo ""
if [ "$ALL_WORKING" = true ]; then
    print_success "🎉 All systems are working! Admin panel should now be accessible."
else
    print_error "⚠️  Some issues remain. Check the logs and configuration."
fi

echo ""
echo "📋 Next Steps"
echo "============="
echo "1. Test the admin panel: https://$DOMAIN/admin"
echo "2. Check browser console for any remaining errors"
echo "3. Monitor logs:"
echo "   - Backend: tail -f /var/log/indikriti-backend.log"
echo "   - Web server: tail -f /var/log/nginx/error.log (or apache2)"
echo ""
echo "4. If issues persist:"
echo "   - Verify SSL certificates are properly configured"
echo "   - Check firewall settings (ports 80, 443, $BACKEND_PORT)"
echo "   - Ensure backend environment variables are set correctly"
