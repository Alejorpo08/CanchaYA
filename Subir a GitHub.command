#!/bin/bash
# CanchaYa — Subir a GitHub (macOS / Linux).
# Doble clic → publica todo en https://github.com/Alejorpo08/CanchaYA.git

cd "$(dirname "$0")"

REMOTE_URL="https://github.com/Alejorpo08/CanchaYA.git"
BRANCH="main"

echo ""
echo "  ╔════════════════════════════════════════════════════════╗"
echo "  ║   CanchaYa  →  Subir a GitHub                          ║"
echo "  ╚════════════════════════════════════════════════════════╝"
echo ""

# 1. Verificar Git
if ! command -v git >/dev/null 2>&1; then
  echo "  ✗ Git no está instalado."
  echo "    En macOS instálalo con: xcode-select --install"
  echo "    O descárgalo de https://git-scm.com/download/mac"
  read -p "Presiona Enter para cerrar."
  exit 1
fi
echo "  ✓ Git encontrado."

# 2. Limpiar repo previo si quedó a medio hacer
if [ -d ".git" ]; then
  echo "  › Limpiando repositorio previo…"
  rm -rf .git
fi

# 3. Inicializar
echo "  › Inicializando repositorio nuevo…"
git init -b "$BRANCH" >/dev/null

# 4. Identidad
if ! git config user.email >/dev/null 2>&1; then
  echo ""
  echo "  ⚠ No tienes identidad de Git configurada."
  read -p "    Email de GitHub: " GIT_EMAIL
  read -p "    Nombre: " GIT_NAME
  git config user.email "$GIT_EMAIL"
  git config user.name  "$GIT_NAME"
fi

# 5. Add + commit
echo "  › Agregando archivos…"
git add .

echo "  › Creando commit inicial…"
git commit -m "feat: implementación completa CanchaYa — SRS SportField S.A.S.

- Backend Node.js + Express + TypeScript + Prisma + PostgreSQL
- Frontend React + Vite + TypeScript + Tailwind
- 10/10 FRQ del SRS implementados
- Reglas BR-01..06 aplicadas y testeadas
- Notificaciones por correo (FRQ-07) con plantillas HTML
- Reportes admin con KPIs y gráficos (FRQ-10)
- Pasarela de pago modular (Mock/Wompi/MercadoPago) con fallback automático
- Lanzadores de un clic Iniciar.bat / Iniciar.command para usuarios no técnicos" >/dev/null

# 6. Remote + push
echo "  › Conectando al repositorio remoto…"
git remote remove origin >/dev/null 2>&1
git remote add origin "$REMOTE_URL"

echo "  › Subiendo a GitHub (puede pedirte iniciar sesión)…"
if ! git push -u origin "$BRANCH"; then
  echo ""
  echo "  ✗ El push falló."
  echo ""
  echo "  Causas comunes:"
  echo "    1. El repositorio ya tiene contenido."
  echo "    2. No tienes permiso de escritura."
  echo "    3. No iniciaste sesión en GitHub."
  echo ""
  echo "  Para forzar el reemplazo (sólo si estás seguro):"
  echo "    git push -u origin $BRANCH --force"
  read -p "Presiona Enter para cerrar."
  exit 1
fi

echo ""
echo "  ✅  Listo. Tu código está en GitHub."
echo "      $REMOTE_URL"
echo ""
open "https://github.com/Alejorpo08/CanchaYA" 2>/dev/null || xdg-open "https://github.com/Alejorpo08/CanchaYA" 2>/dev/null

read -p "Presiona Enter para cerrar."
