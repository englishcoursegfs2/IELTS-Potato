@echo off
cd /d "%~dp0"
echo Open http://localhost:8787 in your browser after startup.
echo Keep this window open while studying. Press Ctrl+C to stop.
node server.js
pause
