# Indikriti Production Deployment Guide

This guide provides comprehensive instructions for deploying the Indikriti e-commerce application to production, eliminating CORS issues by serving both frontend and backend from the same domain.

## 🎯 Solution Overview

The production setup uses a **proxy server** that:
- Serves the frontend static files on the main domain
- Proxies all API requests (`/api/*`) to the backend server
- Eliminates cross-origin requests by serving everything from one domain

## 📋 Prerequisites

- Node.js 16+ and npm 8+
- MySQL database server
- Production server (Linux/Windows)
- Domain name configured to point to your server

## 🚀 Quick Deployment

### Option 1: Automated Deployment (Recommended)

**Linux/macOS:**
```bash
chmod +x deploy-production.sh
./deploy-production.sh
```

**Windows:**
```cmd
deploy-production.bat
```

### Option 2: Manual Deployment

1. **Install Dependencies**
   ```bash
   # Copy production package.json
   cp production-package.json package.json
   npm install --production
   
   # Install frontend dependencies
   cd indikriti_website
   npm install
   cd ..
   
   # Install backend dependencies
   cd backend
   npm install --production
   cd ..
   ```

2. **Build Frontend**
   ```bash
   cd indikriti_website
   npm run build
   cd ..
   cp -r indikriti_website/dist ./dist
   ```

3. **Configure Environment**
   ```bash
   # Backend configuration
   cp backend/.env.production backend/.env
   # Edit backend/.env with your production values
   
   # Frontend configuration (already handled by build)
   ```

4. **Start Production Server**
   ```bash
   NODE_ENV=production node proxy-server.js
   ```

## ⚙️ Configuration

### 1. Frontend Configuration

The frontend automatically uses relative API paths in production:

**File: `indikriti_website/.env.production`**
```env
VITE_API_URL=/api/v1
```

### 2. Backend Configuration

**File: `backend/.env.production`**
```env
NODE_ENV=production
PORT=5001
PRODUCTION_DOMAIN=your-domain.com
ADDITIONAL_DOMAINS=www.your-domain.com,api.your-domain.com

# Database
DB_HOST=localhost
DB_PORT=3306
DB_NAME=indikriti_production
DB_USER=your_db_user
DB_PASSWORD=your_db_password
DB_DIALECT=mysql

# Security
JWT_SECRET=your-super-secure-jwt-secret
SESSION_SECRET=your-super-secure-session-secret
```

### 3. Proxy Server Configuration

The proxy server runs on port 80 (or specified PORT) and:
- Serves frontend files from `/dist`
- Proxies `/api/*` requests to backend on port 5001
- Handles client-side routing for React

## 🌐 Server Options

### Option A: Nginx Proxy (Recommended for High Traffic)

Use the provided `nginx.conf` file:

1. **Install Nginx**
   ```bash
   sudo apt update
   sudo apt install nginx
   ```

2. **Configure Nginx**
   ```bash
   sudo cp nginx.conf /etc/nginx/sites-available/indikriti
   sudo ln -s /etc/nginx/sites-available/indikriti /etc/nginx/sites-enabled/
   sudo nginx -t
   sudo systemctl reload nginx
   ```

3. **Update nginx.conf**
   - Replace `your-domain.com` with your actual domain
   - Update paths to match your deployment directory
   - Configure SSL certificates for HTTPS

### Option B: Express Proxy Server (Simpler Setup)

Use the provided `proxy-server.js`:

1. **Start the proxy server**
   ```bash
   npm start
   ```

2. **For production with process manager**
   ```bash
   npm install -g pm2
   pm2 start proxy-server.js --name indikriti
   pm2 startup
   pm2 save
   ```

## 🔒 Security Considerations

### 1. Environment Variables

**Never commit sensitive data to version control:**
- Database passwords
- JWT secrets
- API keys
- Production domains

### 2. HTTPS Setup

For production, always use HTTPS:

```bash
# Using Let's Encrypt with Certbot
sudo apt install certbot python3-certbot-nginx
sudo certbot --nginx -d your-domain.com -d www.your-domain.com
```

### 3. Firewall Configuration

```bash
# Allow HTTP and HTTPS
sudo ufw allow 80
sudo ufw allow 443
sudo ufw allow 22  # SSH

# Block direct access to backend port
sudo ufw deny 5001
```

## 📊 Monitoring and Maintenance

### 1. Health Checks

The application provides health check endpoints:
- Frontend: `http://your-domain.com/health`
- Backend: `http://your-domain.com/api/v1/health`

### 2. Logging

Logs are stored in the `logs/` directory:
- `production.log` - Application logs
- `error.log` - Error logs
- `access.log` - Access logs (if using nginx)

### 3. Process Management

**Using PM2:**
```bash
pm2 status
pm2 logs indikriti
pm2 restart indikriti
pm2 stop indikriti
```

**Using systemd:**
```bash
sudo systemctl status indikriti
sudo systemctl restart indikriti
sudo systemctl stop indikriti
```

## 🐛 Troubleshooting

### Common Issues

1. **CORS Errors**
   - Ensure `PRODUCTION_DOMAIN` is set correctly in backend `.env`
   - Check that requests are going to relative paths (`/api/v1/...`)
   - Verify proxy configuration is working

2. **404 Errors for React Routes**
   - Ensure proxy server handles client-side routing
   - Check that `try_files` directive is correct in nginx

3. **API Connection Issues**
   - Verify backend is running on port 5001
   - Check firewall settings
   - Ensure database connection is working

4. **Build Failures**
   - Check Node.js version compatibility
   - Ensure all dependencies are installed
   - Verify environment variables are set

### Debug Commands

```bash
# Check if services are running
sudo netstat -tlnp | grep :80
sudo netstat -tlnp | grep :5001

# Test API connectivity
curl http://localhost/api/v1/health
curl http://localhost:5001/api/v1/health

# Check logs
tail -f logs/production.log
sudo tail -f /var/log/nginx/error.log
```

## 🔄 Updates and Maintenance

### Updating the Application

1. **Pull latest changes**
   ```bash
   git pull origin main
   ```

2. **Rebuild and restart**
   ```bash
   ./deploy-production.sh
   pm2 restart indikriti
   ```

### Database Migrations

```bash
cd backend
npm run migrate
npm run seed  # If needed
```

## 📞 Support

For issues or questions:
1. Check the troubleshooting section above
2. Review application logs
3. Verify configuration files
4. Test individual components (frontend build, backend API, proxy)

## 🎉 Success Verification

After deployment, verify everything is working:

1. **Frontend**: Visit `http://your-domain.com`
2. **API**: Visit `http://your-domain.com/api/v1/health`
3. **Navigation**: Test category navigation and product pages
4. **No CORS errors**: Check browser console for errors

Your Indikriti application should now be running in production with no CORS issues!
