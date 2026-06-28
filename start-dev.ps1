# ARIA IDE - Dev Server Launcher
# Right-click this file and choose "Run with PowerShell"

$root = Split-Path -Parent $MyInvocation.MyCommand.Path

Write-Host ""
Write-Host "  ================================" -ForegroundColor Cyan
Write-Host "   ARIA IDE - Starting Dev Servers" -ForegroundColor Cyan
Write-Host "  ================================" -ForegroundColor Cyan
Write-Host ""

# Start backend in a new PowerShell window
Write-Host "  Starting Backend  (http://localhost:3001)..." -ForegroundColor Yellow
Start-Process powershell -ArgumentList "-NoExit", "-Command", `
    "Write-Host 'ARIA Backend' -ForegroundColor Cyan; Set-Location '$root\backend'; npm run dev"

Start-Sleep -Seconds 2

# Start frontend in a new PowerShell window
Write-Host "  Starting Frontend (http://localhost:5173)..." -ForegroundColor Yellow
Start-Process powershell -ArgumentList "-NoExit", "-Command", `
    "Write-Host 'ARIA Frontend' -ForegroundColor Cyan; Set-Location '$root\frontend'; npm run dev"

Write-Host ""
Write-Host "  Both servers are starting in separate windows." -ForegroundColor Green
Write-Host "  Once ready, open: http://localhost:5173" -ForegroundColor Green
Write-Host ""
