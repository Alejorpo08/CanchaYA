#!/usr/bin/env node
/**
 * CanchaYa — Verificador de requisitos.
 *
 * Sin ejecutar nada de la app, comprueba si el equipo del usuario tiene
 * lo necesario y le dice exactamente qué hacer si falta algo.
 */
import { spawnSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const C = {
  reset: '\x1b[0m',
  bold: '\x1b[1m',
  dim: '\x1b[2m',
  green: '\x1b[32m',
  yellow: '\x1b[33m',
  red: '\x1b[31m',
  cyan: '\x1b[36m',
};

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(__dirname, '..');

console.clear();
console.log(`${C.cyan}${C.bold}
╔═══════════════════════════════════════════════════════════╗
║   CanchaYa — Verificación del sistema                     ║
╚═══════════════════════════════════════════════════════════╝
${C.reset}`);

function check(name, ok, detail, hint) {
  const icon = ok ? `${C.green}✓${C.reset}` : `${C.red}✗${C.reset}`;
  console.log(`  ${icon} ${C.bold}${name}${C.reset}  ${C.dim}${detail || ''}${C.reset}`);
  if (!ok && hint) {
    console.log(`     ${C.yellow}→ ${hint}${C.reset}`);
  }
}

function tryRun(cmd, args) {
  const r = spawnSync(cmd, args, {
    encoding: 'utf-8',
    shell: process.platform === 'win32',
  });
  return { ok: r.status === 0, stdout: (r.stdout || '').trim() };
}

let problemas = 0;

// Node.js
const node = tryRun('node', ['--version']);
const nodeMajor = node.ok
  ? parseInt(node.stdout.replace('v', '').split('.')[0], 10)
  : 0;
const nodeOk = node.ok && nodeMajor >= 18;
if (!nodeOk) problemas++;
check(
  'Node.js 18+',
  nodeOk,
  node.ok ? `versión ${node.stdout}` : 'no encontrado',
  !nodeOk ? 'Descarga Node.js desde https://nodejs.org/es/download' : null
);

// npm
const npm = tryRun('npm', ['--version']);
if (!npm.ok) problemas++;
check(
  'npm',
  npm.ok,
  npm.ok ? `versión ${npm.stdout}` : 'no encontrado',
  'Viene con Node.js. Reinstala Node si esto falla.'
);

// Docker
const docker = tryRun('docker', ['--version']);
if (!docker.ok) problemas++;
check(
  'Docker',
  docker.ok,
  docker.ok ? docker.stdout : 'no instalado',
  !docker.ok ? 'Descarga Docker Desktop desde https://www.docker.com/products/docker-desktop/' : null
);

// Docker corriendo
const dockerRunning = tryRun('docker', ['info']);
if (docker.ok && !dockerRunning.ok) problemas++;
if (docker.ok) {
  check(
    'Docker Desktop corriendo',
    dockerRunning.ok,
    dockerRunning.ok ? 'sí' : 'no',
    'Abre Docker Desktop desde el menú Inicio o el Launchpad.'
  );
}

// Estructura del proyecto
const tieneBackend = existsSync(join(ROOT, 'backend', 'package.json'));
const tieneFrontend = existsSync(join(ROOT, 'frontend', 'package.json'));
const tieneCompose = existsSync(join(ROOT, 'docker-compose.yml'));
if (!tieneBackend || !tieneFrontend || !tieneCompose) problemas++;
check(
  'Carpeta del proyecto completa',
  tieneBackend && tieneFrontend && tieneCompose,
  tieneBackend && tieneFrontend && tieneCompose
    ? 'todo en orden'
    : 'faltan archivos',
  'Asegúrate de no haber movido o borrado archivos del proyecto.'
);

// Conexión a internet (para descargar dependencias la primera vez)
let internetOk = false;
try {
  await fetch('https://registry.npmjs.org/', { method: 'HEAD' });
  internetOk = true;
} catch {
  /* no hay internet */
}
check(
  'Conexión a internet',
  internetOk,
  internetOk ? 'disponible' : 'sin conexión',
  'La primera vez se necesita internet para descargar dependencias.'
);

console.log('');
if (problemas === 0) {
  console.log(`${C.green}${C.bold}✅  Todo está listo. Puedes hacer doble clic en "Iniciar".${C.reset}`);
} else {
  console.log(
    `${C.red}${C.bold}⚠️  Encontramos ${problemas} problema(s).${C.reset} Resuelve los puntos marcados arriba antes de iniciar.`
  );
}

console.log(`\n${C.dim}Presiona Enter para cerrar.${C.reset}`);
process.stdin.resume();
process.stdin.on('data', () => process.exit(0));
