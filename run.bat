@echo off
REM HireSense - one-click start on Windows (needs Node.js 18+)
cd /d "%~dp0"
if not exist node_modules ( call npm install )
start "" http://localhost:3000
node src/server.js
