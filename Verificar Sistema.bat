@echo off
setlocal
title CanchaYa - Verificar Sistema
chcp 65001 >nul

cd /d "%~dp0"

where node >nul 2>nul
if errorlevel 1 (
  echo.
  echo  Node.js no esta instalado. Descargalo desde:
  echo  https://nodejs.org/es/download
  echo.
  start "" "https://nodejs.org/es/download"
  pause
  exit /b 1
)

node "_scripts\verificar.mjs"
endlocal
