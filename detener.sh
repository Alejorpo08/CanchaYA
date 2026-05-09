#!/bin/bash
# CanchaYa — Detener todo (Linux).
cd "$(dirname "$0")"

pkill -f "tsx watch" 2>/dev/null
pkill -f "vite" 2>/dev/null

node "_scripts/detener.mjs"
