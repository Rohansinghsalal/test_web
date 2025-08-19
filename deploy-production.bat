@echo off
REM Indikriti Production Deployment Script for Windows
REM This script builds and deploys the Indikriti application for production

echo 🚀 Starting Indikriti Production Deployment...

REM Configuration
set FRONTEND_DIR=indikriti_website
set BACKEND_DIR=backend
set DIST_DIR=dist
set LOGS_DIR=logs

REM Check if required directories exist
echo [INFO] Checking project structure...

if not exist "%FRONTEND_DIR%" (
    echo [ERROR] Frontend directory '%FRONTEND_DIR%' not found!
    exit /b 1
)

if not exist "%BACKEND_DIR%" (
    echo [ERROR] Backend directory '%BACKEND_DIR%' not found!
    exit /b 1
)

echo [SUCCESS] Project structure verified

REM Install dependencies
echo [INFO] Installing production dependencies...

REM Install proxy server dependencies
if exist "production-package.json" (
    copy production-package.json package.json
    npm install --production
    echo [SUCCESS] Proxy server dependencies installed
)

REM Install frontend dependencies
echo [INFO] Installing frontend dependencies...
cd "%FRONTEND_DIR%"
npm install
cd ..
echo [SUCCESS] Frontend dependencies installed

REM Install backend dependencies
echo [INFO] Installing backend dependencies...
cd "%BACKEND_DIR%"
npm install --production
cd ..
echo [SUCCESS] Backend dependencies installed

REM Build frontend
echo [INFO] Building frontend for production...

cd "%FRONTEND_DIR%"

REM Create production environment file if it doesn't exist
if not exist ".env.production" (
    echo [WARNING] .env.production not found, creating default...
    echo VITE_API_URL=/api/v1 > .env.production
)

REM Build the frontend
npm run build

if not exist "dist" (
    echo [ERROR] Frontend build failed - dist directory not created
    exit /b 1
)

cd ..

REM Copy built files to root dist directory
if exist "%DIST_DIR%" (
    rmdir /s /q "%DIST_DIR%"
)

xcopy "%FRONTEND_DIR%\dist" "%DIST_DIR%" /e /i /h
echo [SUCCESS] Frontend built and copied to %DIST_DIR%

REM Setup backend
echo [INFO] Setting up backend for production...

cd "%BACKEND_DIR%"

REM Create production environment file if it doesn't exist
if not exist ".env" (
    if exist ".env.production" (
        echo [INFO] Copying .env.production to .env
        copy .env.production .env
    ) else (
        echo [WARNING] No .env file found. Please create one based on .env.production
    )
)

cd ..
echo [SUCCESS] Backend setup completed

REM Create logs directory
echo [INFO] Setting up logs directory...

if not exist "%LOGS_DIR%" (
    mkdir "%LOGS_DIR%"
    echo [SUCCESS] Logs directory created
) else (
    echo [INFO] Logs directory already exists
)

REM Create Windows service batch file
echo [INFO] Creating Windows service batch file...

echo @echo off > start-production.bat
echo echo Starting Indikriti Production Server... >> start-production.bat
echo set NODE_ENV=production >> start-production.bat
echo node proxy-server.js >> start-production.bat

echo [SUCCESS] Service batch file created: start-production.bat

echo [SUCCESS] 🎉 Deployment completed successfully!
echo [INFO] To start the application:
echo [INFO]   npm start
echo [INFO] 
echo [INFO] To start in production mode:
echo [INFO]   start-production.bat
echo [INFO] 
echo [INFO] Application will be available at: http://localhost
echo [INFO] API will be available at: http://localhost/api/v1
echo [INFO] Health check: http://localhost/health

pause
