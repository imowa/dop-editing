@echo off
echo ===================================================
echo Starting Photo Studio App on Windows...
echo ===================================================
echo Frontend URL: http://localhost:5173
echo Backend API:  http://localhost:3000
echo Data Folder:  %~dp0backend\data
echo ===================================================

if not exist "backend\data" mkdir "backend\data"

echo Starting Backend...
start "Photo Studio Backend" cmd /k "cd backend && set DATA_PATH=%~dp0backend\data&& set SESSION_SECRET=dev-secret-for-local-testing-only&& set CORS_ORIGIN=http://localhost:5173&& set ADMIN_USERNAME=admin&& set ADMIN_PASSWORD=admin123&& npm install && node server.js"

echo Starting Frontend...
start "Photo Studio Frontend" cmd /k "cd frontend && npm install && npm run dev"

echo Waiting for backend server to start on port 3000...
set /a attempts=0

:loop
curl -s http://localhost:3000/api/health >nul 2>&1
if %errorlevel% equ 0 (
    echo Backend is up!
    goto :openbrowser
)

set /a attempts+=1
if %attempts% gtr 20 (
    echo Backend didn't start in time. Opening browser anyway...
    goto :openbrowser
)

timeout /t 3 >nul
goto loop

:openbrowser
echo Opening Browser...
start http://localhost:5173

echo Done! Servers are running.
