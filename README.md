# CanchaYa

Plataforma web para la gestión y reserva de canchas deportivas de **SportField S.A.S.**
Implementación basada en el SRS (ISO/IEC/IEEE 29148:2018).

> Cliente: SportField S.A.S. — Medellín, Colombia
> Equipo: Alejandro Restrepo Higuita · Cristian Mateo Sepúlveda Ochoa
> Año: 2026

---

## Stack tecnológico

| Capa            | Tecnología                                              |
| --------------- | ------------------------------------------------------- |
| Backend         | Node.js 20 · Express · TypeScript                       |
| ORM             | Prisma                                                  |
| Base de datos   | PostgreSQL 16                                           |
| Autenticación   | JWT (jsonwebtoken) + bcrypt                             |
| Validación      | Zod                                                     |
| Frontend        | React 18 · Vite · TypeScript · Tailwind CSS             |
| Estado / HTTP   | Zustand · Axios · React Router 6                        |
| Contenedores    | Docker Compose (PostgreSQL)                             |

---

## Estructura del repositorio

```
CanchaYa/
├── backend/        API REST (Express + Prisma)
├── frontend/       SPA (React + Vite + Tailwind)
├── docs/           Documentación técnica
├── docker-compose.yml
└── README.md
```

---

## 🚀 Inicio rápido (sin terminal)

**Si no eres desarrollador**, abre **[INICIO_RAPIDO.md](INICIO_RAPIDO.md)** —
todo se hace con doble clic, sin escribir un solo comando.

> Resumen: instala **Node.js** y **Docker Desktop**, luego doble clic en
> `Iniciar.bat` (Windows) o `Iniciar.command` (Mac). Listo.

---

## 🛠 Inicio para desarrolladores

### Requisitos previos

- Node.js ≥ 20
- npm ≥ 10
- Docker Desktop (para levantar PostgreSQL localmente)

### Puesta en marcha manual

```bash
# 1. Levantar la base de datos
docker compose up -d

# 2. Backend
cd backend
cp .env.example .env
npm install
npx prisma migrate dev --name init
npm run seed         # crea usuario admin y canchas de ejemplo
npm run dev          # http://localhost:4000
npm test             # ejecuta las pruebas con Vitest

# 3. Frontend
cd ../frontend
cp .env.example .env
npm install
npm run dev          # http://localhost:5173
```

> 💡 Todo lo anterior lo hace automáticamente el script `_scripts/iniciar.mjs`
> (que es lo que invocan los archivos `Iniciar.*` de la raíz).

---

## Funcionalidades implementadas

### Hito 1 — Andamiaje + autenticación

- ✅ Modelo de datos completo (Usuario, Cancha, Horario, Reserva, Pago, Notificación)
- ✅ **FRQ-01** — Registro de usuario (UC-01)
- ✅ **FRQ-02** — Autenticación con JWT (UC-02), bloqueo tras 5 intentos
- ✅ Hashing bcrypt, Helmet, CORS, rate-limit (NFR-03)

### Hito 2 — Reservas y administración

- ✅ **FRQ-03** — Consultar disponibilidad (UC-03) con grilla verde/rojo
- ✅ **FRQ-04** — Crear reserva (UC-04) con simulación de pasarela de pago
- ✅ **FRQ-06** — Cancelar reserva (UC-05) con cálculo automático de reembolso
- ✅ **FRQ-08** — Gestión de canchas (UC-06): CRUD admin
- ✅ **FRQ-09** — Configurar horarios y tarifas
- ✅ Todas las reglas **BR-01 a BR-06** aplicadas en backend
- ✅ Constraint DB de unicidad (`canchaId, fecha, horaInicio`) → previene dobles reservas

### Hito 3 — Notificaciones por correo

- ✅ **FRQ-07** — Notificaciones automáticas con Nodemailer
  - Plantillas HTML para: bienvenida, alerta de bloqueo, confirmación, recordatorio y cancelación de reserva
  - Modo *dry-run* en desarrollo (no requiere SMTP real)
  - Configuración SMTP real lista para producción
- ✅ Recordatorios automáticos 24h antes (cron `node-cron`)
- ✅ Marcado automático de reservas pasadas como `COMPLETADA`

### Hito 4 — Reportes y pruebas

- ✅ **FRQ-10** — Panel de reportes admin con KPIs, ocupación por cancha, gráfico de ingresos por día y listado paginado
- ✅ Pruebas unitarias con Vitest sobre las reglas BR-01..06 y validación de contraseña
- ✅ Reglas de negocio extraídas a módulo puro `reservas.policies.ts`

### Pasarela de pago (FRQ-05)

- ✅ Abstracción `PaymentGateway` (patrón Strategy)
- ✅ Tres providers: `mock` (default), `wompi`, `mercado_pago`
- ✅ **Fallback automático al Mock** si el provider real no está bien configurado (no rompe la app)
- ✅ Endpoint webhook idempotente para confirmaciones asíncronas
- ✅ Documentación detallada en [docs/PAGOS.md](docs/PAGOS.md)

Para activar/desactivar simplemente cambia `PAYMENT_PROVIDER=mock|wompi|mercado_pago` en `.env`.

---

## Trazabilidad SRS → código

Ver [docs/TRAZABILIDAD.md](docs/TRAZABILIDAD.md) para el mapeo completo de requisitos, casos de uso y reglas de negocio.

---

## Licencia

Proyecto académico — SportField S.A.S. © 2026
