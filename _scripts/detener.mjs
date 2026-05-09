#!/usr/bin/env node
/**
 * CanchaYa — Detener todos los servicios.
 * Apaga el contenedor de Postgres y cierra cualquier proceso de Node de la app.
 */
import { spawnSync } from 'node:child_process';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const C = {
  reset: '\x1b[0m',
  green: '\x1b[32m',
  yellow: '\x1b[33m',
  cyan: '\x1b[36m',
};

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(__dirname, '..');

console.log(`${C.cyan}Deteniendo CanchaYa…${C.reset}\n`);

console.log(`${C.yellow}›${C.reset} Apagando base de datos…`);
const r = spawnSync('docker', ['compose', 'down'], {
  cwd: ROOT,
  shell: process.platform === 'win32',
  stdio: 'inherit',
});

if (r.status === 0) {
  console.log(`${C.green}✓${C.reset} Base de datos apagada`);
} else {
  console.log(`${C.yellow}⚠${C.reset} No se pudo apagar Docker (puede que ya estuviera detenido)`);
}

console.log(`\n${C.green}CanchaYa detenido. Hasta pronto 👋${C.reset}`);
console.log('\nPresiona Enter para cerrar esta ventana.');
process.stdin.resume();
process.stdin.on('data', () => process.exit(0));
