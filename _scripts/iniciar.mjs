#!/usr/bin/env node
/**
 * CanchaYa — Orquestador de inicio automático.
 *
 * Hace TODO lo necesario para que la app esté lista, sin intervención del usuario:
 *   1. Verifica que Node y Docker estén instalados.
 *   2. Arranca PostgreSQL en Docker (si no está ya corriendo).
 *   3. Crea los archivos .env si faltan.
 *   4. Instala dependencias de backend y frontend (si node_modules falta).
 *   5. Aplica migraciones de Prisma y ejecuta el seed (la primera vez).
 *   6. Levanta backend y frontend en paralelo.
 *   7. Espera a que ambos respondan.
 *   8. Abre el navegador automáticamente.
 *
 * Diseñado para usuarios no técnicos: cada paso muestra un mensaje claro y, si
 * algo falla, abre la página de descarga del programa que falte.
 */
import { spawn, spawnSync } from 'node:child_process';
import { existsSync, copyFileSync, mkdirSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { setTimeout as wait } from 'node:timers/promises';
import { platform } from 'node:os';

// ────────────────────────────────────────────────────────────
// Helpers de UI: salida con colores y banners amigables
// ────────────────────────────────────────────────────────────
const C = {
  reset: '\x1b[0m',
  bold: '\x1b[1m',
  dim: '\x1b[2m',
  green: '\x1b[32m',
  yellow: '\x1b[33m',
  red: '\x1b[31m',
  cyan: '\x1b[36m',
  blue: '\x1b[34m',
};
const ok = (msg) => console.log(`${C.green}✓${C.reset} ${msg}`);
const info = (msg) => console.log(`${C.cyan}›${C.reset} ${msg}`);
const warn = (msg) => console.log(`${C.yellow}⚠${C.reset}  ${msg}`);
const err = (msg) => console.log(`${C.red}✗${C.reset} ${msg}`);
const step = (n, total, msg) =>
  console.log(`\n${C.bold}${C.blue}[${n}/${total}]${C.reset} ${C.bold}${msg}${C.reset}`);

function banner() {
  console.clear();
  console.log(`${C.green}${C.bold}
╔═══════════════════════════════════════════════════════════╗
║                                                           ║
║           🏟️   C A N C H A Y A   🏟️                       ║
║                                                           ║
║         Plataforma de reservas — SportField               ║
║                                                           ║
╚═══════════════════════════════════════════════════════════╝
${C.reset}`);
  console.log(`${C.dim}Iniciando todo automáticamente. Por favor espera…${C.reset}\n`);
}

// ────────────────────────────────────────────────────────────
// Paths
// ────────────────────────────────────────────────────────────
const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(__dirname, '..');
const BACKEND = join(ROOT, 'backend');
const FRONTEND = join(ROOT, 'frontend');
const TOTAL_STEPS = 7;

// ────────────────────────────────────────────────────────────
// Utilidades
// ────────────────────────────────────────────────────────────
function run(cmd, args, opts = {}) {
  return new Promise((resolveP, rejectP) => {
    const child = spawn(cmd, args, {
      stdio: opts.silent ? 'pipe' : 'inherit',
      shell: process.platform === 'win32',
      cwd: opts.cwd || ROOT,
      env: { ...process.env, ...(opts.env || {}) },
    });
    let stdout = '';
    let stderr = '';
    if (opts.silent) {
      child.stdout.on('data', (d) => (stdout += d.toString()));
      child.stderr.on('data', (d) => (stderr += d.toString()));
    }
    child.on('exit', (code) => {
      if (code === 0) resolveP({ stdout, stderr });
      else rejectP(new Error(`${cmd} salió con código ${code}\n${stderr}`));
    });
    child.on('error', rejectP);
  });
}

function tryRun(cmd, args) {
  const r = spawnSync(cmd, args, {
    encoding: 'utf-8',
    shell: process.platform === 'win32',
  });
  return { ok: r.status === 0, stdout: r.stdout || '', stderr: r.stderr || '' };
}

function openBrowser(url) {
  const p = platform();
  const cmd =
    p === 'darwin' ? 'open' : p === 'win32' ? 'start' : 'xdg-open';
  spawn(cmd, p === 'win32' ? ['', url] : [url], {
    detached: true,
    shell: true,
    stdio: 'ignore',
  }).unref();
}

async function waitForUrl(url, maxSeconds = 60) {
  const start = Date.now();
  while ((Date.now() - start) / 1000 < maxSeconds) {
    try {
      const r = await fetch(url);
      if (r.ok || r.status < 500) return true;
    } catch {
      /* aún no responde */
    }
    await wait(500);
  }
  return false;
}

function exitWithHelp(message, helpUrl) {
  console.log('');
  err(message);
  if (helpUrl) {
    info(`Te abriré la página de descarga en el navegador: ${helpUrl}`);
    openBrowser(helpUrl);
  }
  console.log(`\n${C.dim}Presiona Enter para cerrar esta ventana.${C.reset}`);
  process.stdin.resume();
  process.stdin.on('data', () => process.exit(1));
}

// ────────────────────────────────────────────────────────────
// PASO 1 — Verificar requisitos
// ────────────────────────────────────────────────────────────
async function verificarRequisitos() {
  step(1, TOTAL_STEPS, 'Verificando programas necesarios');

  const node = tryRun('node', ['--version']);
  if (!node.ok) {
    return exitWithHelp(
      'Node.js no está instalado. Es necesario para ejecutar CanchaYa.',
      'https://nodejs.org/es/download'
    );
  }
  const major = parseInt(node.stdout.replace('v', '').split('.')[0], 10);
  if (major < 18) {
    return exitWithHelp(
      `Tu versión de Node.js (${node.stdout.trim()}) es muy antigua. Necesitas Node 18 o superior.`,
      'https://nodejs.org/es/download'
    );
  }
  ok(`Node.js ${node.stdout.trim()} encontrado`);

  const docker = tryRun('docker', ['--version']);
  if (!docker.ok) {
    return exitWithHelp(
      'Docker Desktop no está instalado. Lo necesitamos para la base de datos.',
      'https://www.docker.com/products/docker-desktop/'
    );
  }
  ok(`${docker.stdout.trim()} encontrado`);

  // Verificar que Docker esté corriendo
  const dockerInfo = tryRun('docker', ['info']);
  if (!dockerInfo.ok) {
    return exitWithHelp(
      'Docker Desktop está instalado pero no está corriendo. Ábrelo y vuelve a intentar.',
      null
    );
  }
  ok('Docker está corriendo');
}

// ────────────────────────────────────────────────────────────
// PASO 2 — Asegurar archivos .env
// ────────────────────────────────────────────────────────────
function asegurarEnvs() {
  step(2, TOTAL_STEPS, 'Configurando archivos de entorno');

  const backendEnv = join(BACKEND, '.env');
  const backendEnvExample = join(BACKEND, '.env.example');
  if (!existsSync(backendEnv)) {
    copyFileSync(backendEnvExample, backendEnv);
    ok('Creado backend/.env desde la plantilla');
  } else {
    ok('backend/.env ya existe');
  }

  const frontendEnv = join(FRONTEND, '.env');
  const frontendEnvExample = join(FRONTEND, '.env.example');
  if (!existsSync(frontendEnv)) {
    copyFileSync(frontendEnvExample, frontendEnv);
    ok('Creado frontend/.env desde la plantilla');
  } else {
    ok('frontend/.env ya existe');
  }
}

// ────────────────────────────────────────────────────────────
// PASO 3 — Arrancar PostgreSQL en Docker
// ────────────────────────────────────────────────────────────
async function arrancarPostgres() {
  step(3, TOTAL_STEPS, 'Iniciando base de datos (Postgres en Docker)');

  await run('docker', ['compose', 'up', '-d'], { cwd: ROOT, silent: true });
  ok('Contenedor de Postgres iniciado');

  info('Esperando a que Postgres esté listo…');
  for (let i = 0; i < 60; i++) {
    const r = tryRun('docker', [
      'exec',
      'canchaya-postgres',
      'pg_isready',
      '-U',
      'canchaya',
    ]);
    if (r.ok) {
      ok('Postgres responde');
      return;
    }
    await wait(1000);
  }
  throw new Error('Postgres no respondió tras 60 segundos');
}

// ────────────────────────────────────────────────────────────
// PASO 4 — Instalar dependencias si faltan
// ────────────────────────────────────────────────────────────
async function instalarDependencias() {
  step(4, TOTAL_STEPS, 'Verificando dependencias (esto puede tardar la primera vez)');

  const backendModules = join(BACKEND, 'node_modules');
  if (!existsSync(backendModules)) {
    info('Instalando dependencias del backend… (puede tardar 2-3 min)');
    await run('npm', ['install', '--no-audit', '--no-fund'], { cwd: BACKEND });
    ok('Dependencias del backend instaladas');
  } else {
    ok('Dependencias del backend ya instaladas');
  }

  const frontendModules = join(FRONTEND, 'node_modules');
  if (!existsSync(frontendModules)) {
    info('Instalando dependencias del frontend… (puede tardar 1-2 min)');
    await run('npm', ['install', '--no-audit', '--no-fund'], { cwd: FRONTEND });
    ok('Dependencias del frontend instaladas');
  } else {
    ok('Dependencias del frontend ya instaladas');
  }
}

// ────────────────────────────────────────────────────────────
// PASO 5 — Migraciones y seed
// ────────────────────────────────────────────────────────────
async function prepararBaseDatos() {
  step(5, TOTAL_STEPS, 'Preparando base de datos');

  info('Aplicando migraciones de Prisma…');
  await run('npx', ['prisma', 'migrate', 'deploy'], { cwd: BACKEND }).catch(
    async () => {
      // Si no hay migraciones aún (primer arranque), crear inicial
      info('No hay migraciones previas, creando la inicial…');
      await run('npx', ['prisma', 'migrate', 'dev', '--name', 'init', '--skip-seed'], {
        cwd: BACKEND,
      });
    }
  );
  ok('Esquema sincronizado');

  // Detectar si la BD está vacía para correr seed
  info('Generando cliente Prisma…');
  await run('npx', ['prisma', 'generate'], { cwd: BACKEND, silent: true });

  info('Verificando datos de ejemplo…');
  const check = await run(
    'node',
    [
      '-e',
      `const{PrismaClient}=require('@prisma/client');const p=new PrismaClient();p.cancha.count().then(n=>{console.log(n);process.exit(0)}).catch(()=>process.exit(1))`,
    ],
    { cwd: BACKEND, silent: true }
  );
  const cantidadCanchas = parseInt(check.stdout.trim(), 10) || 0;

  if (cantidadCanchas === 0) {
    info('Cargando datos de ejemplo (admin + canchas)…');
    await run('npm', ['run', 'seed'], { cwd: BACKEND });
    ok('Datos de ejemplo cargados');
  } else {
    ok(`Base de datos lista (${cantidadCanchas} canchas existentes)`);
  }
}

// ────────────────────────────────────────────────────────────
// PASO 6 — Levantar backend + frontend
// ────────────────────────────────────────────────────────────
function levantarServidores() {
  step(6, TOTAL_STEPS, 'Encendiendo el servidor y la aplicación');

  const procesos = [];

  const backend = spawn('npm', ['run', 'dev'], {
    cwd: BACKEND,
    shell: process.platform === 'win32',
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  backend.stdout.on('data', (d) =>
    process.stdout.write(`${C.dim}[api]${C.reset} ${d}`)
  );
  backend.stderr.on('data', (d) =>
    process.stderr.write(`${C.dim}[api]${C.reset} ${d}`)
  );
  procesos.push(backend);
  ok('Backend iniciando…');

  const frontend = spawn('npm', ['run', 'dev'], {
    cwd: FRONTEND,
    shell: process.platform === 'win32',
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  frontend.stdout.on('data', (d) =>
    process.stdout.write(`${C.dim}[ui] ${C.reset} ${d}`)
  );
  frontend.stderr.on('data', (d) =>
    process.stderr.write(`${C.dim}[ui] ${C.reset} ${d}`)
  );
  procesos.push(frontend);
  ok('Frontend iniciando…');

  // Limpieza al cerrar
  const cleanup = () => {
    console.log(`\n${C.yellow}Apagando servidores…${C.reset}`);
    procesos.forEach((p) => {
      try {
        if (process.platform === 'win32') {
          spawnSync('taskkill', ['/pid', p.pid, '/f', '/t']);
        } else {
          p.kill('SIGTERM');
        }
      } catch {
        /* ignorar */
      }
    });
    process.exit(0);
  };
  process.on('SIGINT', cleanup);
  process.on('SIGTERM', cleanup);

  return procesos;
}

// ────────────────────────────────────────────────────────────
// PASO 7 — Esperar y abrir navegador
// ────────────────────────────────────────────────────────────
async function abrirNavegador() {
  step(7, TOTAL_STEPS, 'Esperando a que la aplicación esté lista');

  info('Comprobando backend…');
  const apiOk = await waitForUrl('http://localhost:4000/health', 60);
  if (!apiOk) {
    warn('El backend tarda más de lo normal. Continuando de todos modos…');
  } else {
    ok('Backend respondiendo en http://localhost:4000');
  }

  info('Comprobando aplicación web…');
  const uiOk = await waitForUrl('http://localhost:5173', 60);
  if (!uiOk) {
    warn('El frontend tarda más de lo normal. Abre manualmente: http://localhost:5173');
  } else {
    ok('Aplicación web lista en http://localhost:5173');
  }

  console.log(`\n${C.green}${C.bold}╔══════════════════════════════════════════════════════╗${C.reset}`);
  console.log(`${C.green}${C.bold}║  ✅  CanchaYa está corriendo                          ║${C.reset}`);
  console.log(`${C.green}${C.bold}╠══════════════════════════════════════════════════════╣${C.reset}`);
  console.log(`${C.green}${C.bold}║${C.reset}  🌐 Aplicación: ${C.cyan}http://localhost:5173${C.reset}              ${C.green}${C.bold}║${C.reset}`);
  console.log(`${C.green}${C.bold}║${C.reset}  ⚙️  API:         ${C.cyan}http://localhost:4000${C.reset}              ${C.green}${C.bold}║${C.reset}`);
  console.log(`${C.green}${C.bold}╠══════════════════════════════════════════════════════╣${C.reset}`);
  console.log(`${C.green}${C.bold}║${C.reset}  Cuentas de prueba:                                  ${C.green}${C.bold}║${C.reset}`);
  console.log(`${C.green}${C.bold}║${C.reset}    Admin:   admin@canchaya.co  /  Admin1234*         ${C.green}${C.bold}║${C.reset}`);
  console.log(`${C.green}${C.bold}║${C.reset}    Usuario: juan@correo.co     /  Usuario1234*       ${C.green}${C.bold}║${C.reset}`);
  console.log(`${C.green}${C.bold}╠══════════════════════════════════════════════════════╣${C.reset}`);
  console.log(`${C.green}${C.bold}║${C.reset}  ${C.yellow}Para detener: cierra esta ventana o presiona Ctrl+C${C.reset} ${C.green}${C.bold}║${C.reset}`);
  console.log(`${C.green}${C.bold}╚══════════════════════════════════════════════════════╝${C.reset}\n`);

  await wait(1500);
  openBrowser('http://localhost:5173');
}

// ────────────────────────────────────────────────────────────
// MAIN
// ────────────────────────────────────────────────────────────
(async () => {
  banner();
  try {
    await verificarRequisitos();
    asegurarEnvs();
    await arrancarPostgres();
    await instalarDependencias();
    await prepararBaseDatos();
    levantarServidores();
    await abrirNavegador();
    // Mantener el proceso vivo para que los servidores sigan corriendo
    await new Promise(() => {});
  } catch (e) {
    console.error('');
    err(`Algo salió mal: ${e.message}`);
    console.log(`\n${C.dim}Si el problema persiste, contacta al equipo técnico.${C.reset}`);
    console.log(`${C.dim}Presiona Enter para cerrar esta ventana.${C.reset}`);
    process.stdin.resume();
    process.stdin.on('data', () => process.exit(1));
  }
})();
