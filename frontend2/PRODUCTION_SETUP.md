# Production Setup Guide for Indikriti Frontend

## 🚀 Production Deployment Options

This guide provides multiple solutions for deploying the Indikriti frontend in production with proper API proxy configuration.

---

## 📋 **Prerequisites**

1. **Backend server** running on port 5001 (or your configured port)
2. **Node.js** installed on production server
3. **npm** or **yarn** package manager

---

## 🔧 **Option 1: Express Server with Proxy (Recommended)**

This is the **recommended approach** for production deployment.

### **Step 1: Build the Application**

```bash
# Install dependencies
npm install

# Build for production
npm run build:prod
```

### **Step 2: Configure Environment Variables**

Create or update `.env.production`:

```env
# Production Environment Configuration

# API Configuration - Use full backend URL
VITE_API_URL=http://localhost:5001/api/v1

# Socket.IO Configuration
VITE_SOCKET_URL=http://localhost:5001

# Environment
VITE_NODE_ENV=production

# App Configuration
VITE_APP_NAME=Indikriti Admin Dashboard
VITE_APP_VERSION=1.0.0

# For different deployment scenarios, update these URLs:
# Local deployment: http://localhost:5001
# VPS deployment: http://your-server-ip:5001
# Domain deployment: https://api.yourdomain.com
```

### **Step 3: Start Production Server**

```bash
# Start with default backend (localhost:5001)
npm run start:prod

# OR start with custom backend URL
BACKEND_URL=http://your-backend-server:5001 npm run start:prod

# OR start with environment variables
PORT=3000 BACKEND_URL=http://localhost:5001 npm run start:prod
```

### **Step 4: Access Application**

- **Frontend**: http://localhost:3000
- **API Proxy**: http://localhost:3000/api/* → http://localhost:5001/api/*
- **Socket.IO Proxy**: http://localhost:3000/socket.io/* → http://localhost:5001/socket.io/*

---

## 🔧 **Option 2: Static File Hosting with External Proxy**

For deployment on static hosting services (Netlify, Vercel, etc.)

### **Step 1: Configure Environment for Static Hosting**

Update `.env.production`:

```env
# For static hosting - use full backend URLs
VITE_API_URL=https://your-backend-domain.com/api/v1
VITE_SOCKET_URL=https://your-backend-domain.com
VITE_NODE_ENV=production
```

### **Step 2: Build and Deploy**

```bash
npm run build:prod
# Deploy the 'dist' folder to your static hosting service
```

### **Step 3: Configure CORS on Backend**

Ensure your backend allows requests from your frontend domain:

```javascript
// In your backend CORS configuration
app.use(cors({
  origin: ['https://your-frontend-domain.com', 'http://localhost:3000'],
  credentials: true
}));
```

---

## 🔧 **Option 3: Nginx Reverse Proxy**

For advanced production deployments with Nginx.

### **Step 1: Build Static Files**

```bash
npm run build:prod
```

### **Step 2: Nginx Configuration**

```nginx
server {
    listen 80;
    server_name your-domain.com;
    
    # Serve static files
    location / {
        root /path/to/your/dist/folder;
        try_files $uri $uri/ /index.html;
    }
    
    # Proxy API requests to backend
    location /api/ {
        proxy_pass http://localhost:5001;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }
    
    # Proxy Socket.IO requests
    location /socket.io/ {
        proxy_pass http://localhost:5001;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection "upgrade";
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }
}
```

---

## 🧪 **Testing Your Production Setup**

### **Test API Connectivity**

```bash
# Test if frontend can reach backend through proxy
curl -X GET "http://localhost:3000/api/v1/products" -H "Content-Type: application/json"

# Test specific endpoints
curl -X GET "http://localhost:3000/api/v1/products/brands/indikriti/hierarchy"
curl -X GET "http://localhost:3000/api/v1/sales-discounts"
```

### **Test Frontend Application**

1. **Open browser**: http://localhost:3000
2. **Check console**: No 404 errors for API calls
3. **Test products page**: Should display products data
4. **Test login**: Authentication should work
5. **Test real-time features**: Socket.IO connection

---

## 🔍 **Troubleshooting**

### **Common Issues and Solutions**

#### **1. API 404 Errors**
```
Error: GET /api/v1/products 404 (Not Found)
```
**Solution**: 
- Check if backend server is running on correct port
- Verify `BACKEND_URL` environment variable
- Check proxy configuration in `server.js`

#### **2. CORS Errors**
```
Error: Access to fetch at 'http://localhost:5001/api/v1/products' from origin 'http://localhost:3000' has been blocked by CORS policy
```
**Solution**:
- Configure CORS on backend to allow frontend origin
- Use proxy server (Option 1) to avoid CORS issues

#### **3. Socket.IO Connection Failed**
```
Error: WebSocket connection failed
```
**Solution**:
- Check if backend Socket.IO server is running
- Verify `VITE_SOCKET_URL` configuration
- Check proxy configuration for WebSocket upgrade

#### **4. Environment Variables Not Loading**
```
Error: VITE_API_URL is undefined
```
**Solution**:
- Ensure `.env.production` file exists
- Restart development/production server
- Check environment variable names start with `VITE_`

---

## 📝 **Environment Variables Reference**

| Variable | Description | Example |
|----------|-------------|---------|
| `VITE_API_URL` | Backend API base URL | `http://localhost:5001/api/v1` |
| `VITE_SOCKET_URL` | Socket.IO server URL | `http://localhost:5001` |
| `VITE_NODE_ENV` | Environment mode | `production` |
| `PORT` | Frontend server port | `3000` |
| `BACKEND_URL` | Backend server URL for proxy | `http://localhost:5001` |

---

## 🎯 **Quick Start Commands**

```bash
# Development
npm run dev

# Production build and serve
npm run serve

# Production build only
npm run build:prod

# Production server only
npm run start:prod

# Custom backend URL
BACKEND_URL=http://your-server:5001 npm run start:prod
```

---

## ✅ **Production Checklist**

- [ ] Backend server running and accessible
- [ ] Environment variables configured
- [ ] Production dependencies installed
- [ ] Application built successfully
- [ ] API endpoints responding correctly
- [ ] CORS configured (if using static hosting)
- [ ] Socket.IO connection working
- [ ] Error handling and logging configured
- [ ] SSL/HTTPS configured (for production domains)

---

## 🆘 **Support**

If you encounter issues:

1. **Check logs**: Both frontend and backend console logs
2. **Verify endpoints**: Test API endpoints directly with curl
3. **Check network**: Ensure no firewall blocking connections
4. **Review configuration**: Double-check environment variables and proxy settings

For additional support, refer to the main project documentation or contact the development team.
