#!/bin/bash
cd "$(dirname "$0")"

if ! command -v node >/dev/null 2>&1; then
  echo ""
  echo "  Node.js no está instalado. Descárgalo desde:"
  echo "  https://nodejs.org/es/download"
  echo ""
  open "https://nodejs.org/es/download"
  read -p "Presiona Enter para cerrar."
  exit 1
fi

node "_scripts/verificar.mjs"
