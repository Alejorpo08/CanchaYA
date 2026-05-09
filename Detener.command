#!/bin/bash
# CanchaYa — Detener todo (macOS).
cd "$(dirname "$0")"

# Apagar procesos de Node de este proyecto si quedaron sueltos
pkill -f "tsx watch" 2>/dev/null
pkill -f "vite" 2>/dev/null

node "_scripts/detener.mjs"
