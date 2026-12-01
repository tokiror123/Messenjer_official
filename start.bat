@echo off
chcp 65001 >nul
cd /d "%~dp0"
where node >nul 2>nul
if errorlevel 1 (
  echo Node.js не установлен. Скачай LTS с https://nodejs.org и запусти этот файл снова.
  pause
  exit /b
)
node server.js
pause
