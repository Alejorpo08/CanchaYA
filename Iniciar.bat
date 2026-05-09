@echo off
setlocal
title CanchaYa - Iniciando
chcp 65001 >nul

REM ───────────────────────────────────────────────────
REM Lanzador de un clic para Windows.
REM Doble click → arranca todo y abre el navegador.
REM ───────────────────────────────────────────────────

cd /d "%~dp0"

where node >nul 2>nul
if errorlevel 1 (
  echo.
  echo  [X] Node.js no esta instalado en este equipo.
  echo.
  echo  CanchaYa necesita Node.js para funcionar.
  echo  Te abrire la pagina de descarga en el navegador.
  echo.
  echo  Despues de instalarlo, vuelve a hacer doble clic en "Iniciar".
  echo.
  start "" "https://nodejs.org/es/download"
  pause
  exit /b 1
)

node "_scripts\iniciar.mjs"

if errorlevel 1 (
  echo.
  echo  [!] Hubo un problema al iniciar.
  pause
)
endlocal
