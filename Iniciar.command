#!/bin/bash
# CanchaYa — Lanzador de un clic para macOS.
# Doble click en Finder → arranca todo y abre el navegador.

cd "$(dirname "$0")"

if ! command -v node >/dev/null 2>&1; then
  echo ""
  echo "  ✗ Node.js no está instalado en este Mac."
  echo ""
  echo "  CanchaYa necesita Node.js para funcionar."
  echo "  Te abriré la página de descarga en el navegador."
  echo ""
  echo "  Después de instalarlo, vuelve a hacer doble clic en 'Iniciar'."
  echo ""
  open "https://nodejs.org/es/download"
  echo "Presiona Enter para cerrar."
  read
  exit 1
fi

node "_scripts/iniciar.mjs"

if [ $? -ne 0 ]; then
  echo ""
  echo "  ⚠ Hubo un problema al iniciar."
  echo "Presiona Enter para cerrar."
  read
fi
