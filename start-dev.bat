@echo off
title ARIA IDE - Dev Launcher
echo.
echo  ================================
echo   ARIA IDE - Starting Dev Servers
echo  ================================
echo.

:: Start backend in its own window
start "ARIA Backend (port 3001)" cmd /k "cd /d "%~dp0backend" && echo Starting ARIA Backend... && npm run dev"

:: Small delay so backend gets a head start
timeout /t 2 /nobreak > nul

:: Start frontend in its own window
start "ARIA Frontend (port 5173)" cmd /k "cd /d "%~dp0frontend" && echo Starting ARIA Frontend... && npm run dev"

echo.
echo  Both servers are starting in separate windows.
echo  Once ready, open: http://localhost:5173
echo.
echo  Press any key to close this launcher window...
pause > nul
