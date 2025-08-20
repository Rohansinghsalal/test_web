# Production Deployment Guide

## Issues Fixed

### ✅ JWT Authentication Middleware
- **Problem**: JWT malformed errors due to improper token parsing
- **Solution**: Enhanced token validation with proper Bearer token extraction and format checking
- **File**: `backend/middleware/auth.js`

### ✅ Socket.IO CORS Configuration  
- **Problem**: CORS blocking connections from preview ports (4173, 4174, etc.)
- **Solution**: Added all common Vite preview ports to allowed origins
- **File**: `backend/server.js`

### ✅ Frontend Socket.IO Connection Logic
- **Problem**: Production builds connecting to wrong URL (frontend instead of backend)
- **Solution**: Enhanced URL detection to connect to backend (localhost:5001) in local preview mode
- **File**: `frontend2/src/context/SocketContext.jsx`

### ✅ Login API Error Handling
- **Problem**: Generic 500 errors without specific error details
- **Solution**: Added detailed error handling for database and validation errors
- **File**: `backend/controllers/auth/AuthController.js`

## Local Testing Results

✅ **Backend Server**: Running on http://localhost:5001  
✅ **Frontend Preview**: Running on http://localhost:4174  
✅ **Socket.IO Connections**: Successfully connecting and joining rooms  
✅ **API Endpoints**: Working correctly  
✅ **CORS**: No more blocking errors  

## VPS Deployment Instructions

### 1. Backend Deployment

#### Environment Configuration
Update your VPS backend `.env` file:

```bash
# Production Environment
NODE_ENV=production
PORT=5001

# Database Configuration
DB_HOST=localhost
DB_PORT=3306
DB_USER=your_db_user
DB_PASSWORD=your_db_password
DB_NAME=your_db_name
DB_DIALECT=mysql

# JWT Configuration
JWT_SECRET=your_secure_jwt_secret_here
JWT_EXPIRES_IN=7d
JWT_REFRESH_SECRET=your_secure_refresh_secret_here
JWT_REFRESH_EXPIRES_IN=30d

# Production Domain Configuration
PRODUCTION_DOMAIN=your-domain.com
ADDITIONAL_DOMAINS=www.your-domain.com,api.your-domain.com
```

#### Start Backend Service
```bash
cd backend
npm install --production
npm start
```

### 2. Frontend Deployment

#### Build for Production
```bash
cd frontend2
# Copy VPS environment configuration
cp .env.vps .env.production
# Update .env.production with your actual domain
nano .env.production
# Build for production
npm install
npm run build
```

#### Deploy to Web Server
```bash
# Create deployment package
tar -czf frontend-dist.tar.gz dist/
# Upload to your VPS and extract
scp frontend-dist.tar.gz user@your-vps:/var/www/
ssh user@your-vps
cd /var/www/
tar -xzf frontend-dist.tar.gz
```

### 3. Nginx Configuration

Create/update your Nginx configuration:

```nginx
server {
    listen 80;
    listen 443 ssl;
    server_name your-domain.com www.your-domain.com;
    
    # SSL configuration (if using HTTPS)
    ssl_certificate /path/to/your/certificate.crt;
    ssl_certificate_key /path/to/your/private.key;
    
    # Root directory for frontend static files
    root /var/www/dist;
    index index.html;
    
    # API proxy - Forward all /api requests to the backend server
    location /api/ {
        proxy_pass http://localhost:5001/api/;
        
        # Proxy headers
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_set_header X-Forwarded-Host $host;
        proxy_set_header X-Forwarded-Port $server_port;
        
        # Timeout settings
        proxy_connect_timeout 60s;
        proxy_send_timeout 60s;
        proxy_read_timeout 60s;
        
        # Buffer settings
        proxy_buffering on;
        proxy_buffer_size 4k;
        proxy_buffers 8 4k;
    }
    
    # Socket.io proxy for real-time features
    location /socket.io/ {
        proxy_pass http://localhost:5001/socket.io/;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection "upgrade";
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }
    
    # Serve static files with caching
    location ~* \.(js|css|png|jpg|jpeg|gif|ico|svg|woff|woff2|ttf|eot)$ {
        expires 1y;
        add_header Cache-Control "public, immutable";
        try_files $uri =404;
    }
    
    # Handle client-side routing
    location / {
        try_files $uri $uri/ /index.html;
    }
}
```

### 4. Process Management (PM2)

Install and configure PM2 for backend process management:

```bash
# Install PM2 globally
npm install -g pm2

# Create PM2 ecosystem file
cat > ecosystem.config.js << EOF
module.exports = {
  apps: [{
    name: 'indikriti-backend',
    script: 'server.js',
    cwd: '/path/to/your/backend',
    instances: 1,
    exec_mode: 'fork',
    env: {
      NODE_ENV: 'production',
      PORT: 5001
    },
    error_file: './logs/err.log',
    out_file: './logs/out.log',
    log_file: './logs/combined.log',
    time: true
  }]
};
EOF

# Start the application
pm2 start ecosystem.config.js
pm2 save
pm2 startup
```

### 5. Verification Steps

1. **Check Backend Health**:
   ```bash
   curl http://localhost:5001/api/v1/health
   ```

2. **Test Socket.IO Connection**:
   ```bash
   curl -I http://localhost:5001/socket.io/
   ```

3. **Verify Frontend**:
   - Open https://your-domain.com
   - Check browser console for Socket.IO connection success
   - Test login functionality

### 6. Troubleshooting

#### Common Issues:

1. **Socket.IO Connection Failed**:
   - Check Nginx proxy configuration
   - Verify backend is running on port 5001
   - Check firewall settings

2. **API Calls Failing**:
   - Verify Nginx API proxy configuration
   - Check backend logs: `pm2 logs indikriti-backend`
   - Ensure database connection is working

3. **CORS Errors**:
   - Update `PRODUCTION_DOMAIN` in backend `.env`
   - Restart backend service: `pm2 restart indikriti-backend`

4. **JWT Authentication Issues**:
   - Verify JWT_SECRET is set in production `.env`
   - Check token format in browser developer tools
   - Clear browser localStorage and try again

### 7. Security Considerations

- Use strong JWT secrets (minimum 64 characters)
- Enable HTTPS with valid SSL certificates
- Configure firewall to only allow necessary ports
- Regularly update dependencies
- Monitor logs for suspicious activity
- Use environment variables for sensitive data

## Support

If you encounter issues during deployment, check:
1. Backend logs: `pm2 logs indikriti-backend`
2. Nginx error logs: `tail -f /var/log/nginx/error.log`
3. Browser developer console for frontend errors
