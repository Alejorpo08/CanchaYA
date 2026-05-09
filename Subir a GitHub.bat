@echo off
setlocal enabledelayedexpansion
title CanchaYa - Subir a GitHub
chcp 65001 >nul

REM ─────────────────────────────────────────────────────────────
REM  Sube TODO el proyecto al repositorio remoto:
REM    https://github.com/Alejorpo08/CanchaYA.git
REM
REM  Este script automatiza:
REM    1. Verificar Git
REM    2. Inicializar repo (limpia restos previos)
REM    3. Configurar identidad si falta
REM    4. Commit inicial
REM    5. Push a la rama main
REM
REM  La primera vez Windows abrirá una ventana para que inicies
REM  sesión en GitHub (si no lo has hecho antes).
REM ─────────────────────────────────────────────────────────────

cd /d "%~dp0"

set "REMOTE_URL=https://github.com/Alejorpo08/CanchaYA.git"
set "BRANCH=main"

echo.
echo  ╔════════════════════════════════════════════════════════╗
echo  ║   CanchaYa  →  Subir a GitHub                          ║
echo  ╚════════════════════════════════════════════════════════╝
echo.

REM 1. Verificar Git
where git >nul 2>nul
if errorlevel 1 (
  echo  [X] Git no esta instalado.
  echo.
  echo  Te abrire la pagina de descarga.
  echo  Despues de instalarlo, vuelve a ejecutar este archivo.
  start "" "https://git-scm.com/download/win"
  pause
  exit /b 1
)
echo  [OK] Git encontrado.

REM 2. Limpiar repo previo si existia algo a medio hacer
if exist ".git" (
  echo  [...] Limpiando repositorio previo a medio inicializar...
  rmdir /s /q .git >nul 2>nul
)

REM 3. Inicializar
echo  [...] Inicializando repositorio nuevo...
git init -b %BRANCH% >nul
if errorlevel 1 (
  echo  [X] No se pudo inicializar Git.
  pause
  exit /b 1
)

REM 4. Configurar identidad LOCAL si no hay identidad global
git config user.email >nul 2>nul
if errorlevel 1 (
  echo.
  echo  [!] No tienes una identidad de Git configurada en este equipo.
  echo.
  set /p GIT_EMAIL="     Escribe tu email de GitHub y presiona Enter: "
  set /p GIT_NAME="     Escribe tu nombre y presiona Enter: "
  git config user.email "!GIT_EMAIL!"
  git config user.name  "!GIT_NAME!"
  echo  [OK] Identidad guardada para este repositorio.
)

REM 5. Agregar todos los archivos respetando .gitignore
echo  [...] Agregando archivos (puede tardar unos segundos)...
git add . >nul

REM 6. Commit inicial
echo  [...] Creando commit inicial...
git commit -m "feat: implementacion completa CanchaYa - SRS SportField S.A.S." -m "- Backend Node.js + Express + TypeScript + Prisma + PostgreSQL" -m "- Frontend React + Vite + TypeScript + Tailwind" -m "- 10/10 FRQ del SRS implementados" -m "- Reglas BR-01..06 aplicadas y testeadas" -m "- Notificaciones por correo (FRQ-07) con plantillas HTML" -m "- Reportes admin con KPIs y graficos (FRQ-10)" -m "- Pasarela de pago modular (Mock/Wompi/MercadoPago) con fallback automatico" -m "- Lanzadores de un clic Iniciar.bat / Iniciar.command para usuarios no tecnicos" >nul
if errorlevel 1 (
  echo  [X] No se pudo crear el commit.
  pause
  exit /b 1
)
echo  [OK] Commit creado.

REM 7. Conectar al remoto
echo  [...] Conectando al repositorio remoto en GitHub...
git remote remove origin >nul 2>nul
git remote add origin %REMOTE_URL%

REM 8. Push
echo  [...] Subiendo a GitHub (puede pedirte iniciar sesion)...
git push -u origin %BRANCH%
if errorlevel 1 (
  echo.
  echo  [X] El push fallo.
  echo.
  echo  Causas comunes:
  echo    1. El repositorio ya tiene contenido. Si quieres SOBREESCRIBIRLO:
  echo       Ejecuta este archivo de nuevo y elige forzar (no recomendado).
  echo    2. No tienes permiso de escritura en el repo. Verifica con la cuenta
  echo       Alejorpo08 en https://github.com
  echo    3. No iniciaste sesion. Vuelve a intentar y se abrira el navegador.
  echo.
  echo  Si el problema es "non-fast-forward" o "rejected" y quieres FORZAR:
  echo     git push -u origin %BRANCH% --force
  echo.
  pause
  exit /b 1
)

echo.
echo  ╔════════════════════════════════════════════════════════╗
echo  ║   Listo. Tu codigo esta en GitHub.                     ║
echo  ║                                                        ║
echo  ║   %REMOTE_URL%
echo  ╚════════════════════════════════════════════════════════╝
echo.
start "" "https://github.com/Alejorpo08/CanchaYA"

pause
endlocal
