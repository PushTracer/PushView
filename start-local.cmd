@echo off
setlocal
cd /d "%~dp0"
where node.exe >nul 2>nul
if errorlevel 1 (
  echo Node.js 20 or newer is required.
  pause
  exit /b 1
)
echo Open http://127.0.0.1:18474/ in your browser.
echo Press Ctrl+C to stop.
node scripts/serve.mjs 18474
if errorlevel 1 pause
