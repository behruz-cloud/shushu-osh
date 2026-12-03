@echo off
title Shu Shu Osh server
cd /d "%~dp0"
where node >nul 2>nul || (echo Node.js topilmadi. https://nodejs.org dan ornating & pause & exit /b)
start "" http://localhost:3000/demo
node server\index.js
pause
