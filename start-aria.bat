@echo off
echo Starting ARIA IDE...

:: Kill anything already on these ports
for /f "tokens=5" %%a in ('netstat -ano 2^>nul ^| findstr ":3001 "') do taskkill /PID %%a /F >nul 2>&1
for /f "tokens=5" %%a in ('netstat -ano 2^>nul ^| findstr ":5173 "') do taskkill /PID %%a /F >nul 2>&1

:: Start backend in new window
start "ARIA Backend" cmd /k "cd /d "%~dp0backend" && npm run dev"

:: Wait 3 seconds for backend to bind
timeout /t 3 /nobreak >nul

:: Start frontend in new window
start "ARIA Frontend" cmd /k "cd /d "%~dp0frontend" && npm run dev"

echo.
echo Both servers launching in separate windows.
echo Open http://localhost:5173 after a few seconds.
echo.
