@echo off
title App Comida - Windows
echo Iniciando Backend (NestJS)...
start "App Comida Backend" cmd /k "cd /d "%~dp0backend" && npm run start:dev"
timeout /t 3 /nobreak >nul
echo Iniciando App Web para Windows 10/11...
cd /d "%~dp0frontend"
npm run web
