#!/bin/bash
# CanchaYa — Lanzador para Linux.
# Ejecutar con: ./iniciar.sh  (o doble clic si tu gestor de archivos lo permite)

cd "$(dirname "$0")"

if ! command -v node >/dev/null 2>&1; then
  echo ""
  echo "  ✗ Node.js no está instalado."
  echo ""
  echo "  Instálalo con tu gestor de paquetes, por ejemplo:"
  echo "    Ubuntu/Debian:  sudo apt install nodejs npm"
  echo "    Fedora:         sudo dnf install nodejs npm"
  echo "    Arch:           sudo pacman -S nodejs npm"
  echo ""
  echo "  O descárgalo de https://nodejs.org/es/download"
  echo ""
  read -p "Presiona Enter para cerrar."
  exit 1
fi

node "_scripts/iniciar.mjs"

if [ $? -ne 0 ]; then
  echo ""
  echo "  ⚠ Hubo un problema al iniciar."
  read -p "Presiona Enter para cerrar."
fi
