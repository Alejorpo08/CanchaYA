@echo off
setlocal
title CanchaYa - Detener
chcp 65001 >nul

cd /d "%~dp0"

REM Apagar procesos de Node que pertenezcan a este proyecto
echo Cerrando ventanas de servidores...
taskkill /f /im node.exe >nul 2>nul

node "_scripts\detener.mjs"

endlocal
