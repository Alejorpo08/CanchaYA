# Trazabilidad SRS → Implementación

Este documento mapea los elementos del SRS contra el código generado en los hitos del proyecto CanchaYa.

## 1. Requisitos funcionales cubiertos

| ID         | Requisito                  | Estado  | Archivos clave |
| ---------- | -------------------------- | ------- | -------------- |
| FRQ-01     | Registrar usuario          | ✅ | `backend/src/modules/auth/auth.service.ts → register()`<br>`frontend/src/pages/RegisterPage.tsx` |
| FRQ-02     | Autenticar usuario         | ✅ | `backend/src/modules/auth/auth.service.ts → login()`<br>`frontend/src/pages/LoginPage.tsx` |
| FRQ-03     | Consultar disponibilidad   | ✅ | `backend/src/modules/reservas/disponibilidad.service.ts`<br>`frontend/src/pages/DisponibilidadPage.tsx` |
| FRQ-04     | Crear reserva              | ✅ | `backend/src/modules/reservas/reservas.service.ts → crearReserva()`<br>`frontend/src/pages/ReservarPage.tsx` |
| FRQ-05     | Procesar pago en línea     | ✅ | Patrón Strategy con 3 providers (Mock/Wompi/Mercado Pago) en `backend/src/modules/pagos/`. Webhook idempotente. Fallback automático a Mock si el provider real no está configurado. Ver [docs/PAGOS.md](./PAGOS.md). |
| FRQ-06     | Cancelar reserva           | ✅ | `reservas.service.ts → cancelarReserva()`<br>`frontend/src/pages/MisReservasPage.tsx` |
| FRQ-07     | Enviar notificaciones      | ✅ | `backend/src/modules/notificaciones/` (mailer, plantillas HTML, scheduler) |
| FRQ-08     | Gestionar canchas          | ✅ | `backend/src/modules/canchas/canchas.service.ts`<br>`frontend/src/pages/admin/GestionCanchasPage.tsx` |
| FRQ-09     | Configurar horarios/tarifas | ✅ | `actualizarTarifaFranja()` en `canchas.service.ts` |
| FRQ-10     | Generar reportes           | ✅ | `backend/src/modules/reportes/`<br>`frontend/src/pages/admin/ReportesPage.tsx` |

## 2. Requisitos no funcionales

| ID     | Requisito           | Estado | Implementación |
| ------ | ------------------- | ------ | -------------- |
| NFR-01 | Tiempo de respuesta | 🟡 Parcial | Conexiones DB persistentes via Prisma singleton, índices en consultas frecuentes, agregaciones SQL (no N+1) en reportes |
| NFR-02 | Disponibilidad 99.5%| ⏳ DevOps | Definido a nivel de despliegue (no aplica a código) |
| NFR-03 | Cifrado de datos    | ✅ | bcrypt (12 rounds), JWT firmado, Helmet headers, CORS estricto |
| NFR-04 | Diseño responsivo   | ✅ | Tailwind responsive utilities en todas las páginas |
| NFR-05 | Escalabilidad       | 🟡 Parcial | Stateless backend (JWT), pool de conexiones de Prisma, transacciones para evitar dobles reservas, scheduler con cron |

## 3. Reglas de negocio (BR-01..06)

Todas las reglas están **parametrizadas** en `.env`, **centralizadas** en `reservas.policies.ts` (funciones puras) y **probadas** con Vitest:

| Regla  | Descripción                         | Variable / Validación                                       | Test |
| ------ | ----------------------------------- | ----------------------------------------------------------- | ---- |
| BR-01  | Reserva con ≥2h de anticipación     | `cumpleAnticipacion()` en policies                          | ✅   |
| BR-02  | Cancelación gratuita ≥12h antes     | `aplicaReembolso()` en policies                             | ✅   |
| BR-03  | Máximo 3 reservas activas           | `permiteNuevaReserva()` en policies                         | ✅   |
| BR-04  | Pago obligatorio                    | Reserva inicia `PENDIENTE_PAGO`; sólo pasa a `CONFIRMADA` si el pago se aprueba | (integración) |
| BR-05  | Operación L–D 6:00 a.m. – 10:00 p.m. | `dentroHorarioOperacion()` en policies                      | ✅   |
| BR-06  | Franja fija de 1 hora               | `calcularHoraFin()` en policies + `horaFin = horaInicio + 1` | ✅   |

Adicional: el constraint único `(canchaId, fecha, horaInicio)` en la tabla `reservas` previene **dobles reservas concurrentes** a nivel de base de datos.

## 4. Casos de uso

| CU     | Nombre                        | Estado | Notas |
| ------ | ----------------------------- | ------ | ----- |
| UC-01  | Registrar usuario             | ✅ | FA1: correo duplicado · FE1: contraseña inválida (test) |
| UC-02  | Autenticar usuario            | ✅ | FA1: credenciales incorrectas · FE1: bloqueo tras 5 intentos + correo de alerta |
| UC-03  | Consultar disponibilidad      | ✅ | FA1: sin disponibilidad cubierto en UI |
| UC-04  | Crear reserva                 | ✅ | FA1: pago rechazado (~5% en simulación) · FE1: límite reservas (test) |
| UC-05  | Cancelar reserva              | ✅ | FE1: reserva ya pasada · cálculo de reembolso por BR-02 (test) |
| UC-06  | Gestionar canchas             | ✅ | FA1 modificar · FA2 deshabilitar · FE1 cancha con reservas activas |

## 5. Endpoints disponibles

```
# Auth
POST   /api/v1/auth/register             → UC-01 / FRQ-01
POST   /api/v1/auth/login                → UC-02 / FRQ-02
GET    /api/v1/auth/me                   → datos del usuario autenticado

# Canchas
GET    /api/v1/canchas                   → listar (cualquier autenticado)
GET    /api/v1/canchas/:id               → detalle
POST   /api/v1/canchas                   → crear (ADMIN)
PATCH  /api/v1/canchas/:id               → modificar (ADMIN)
POST   /api/v1/canchas/:id/deshabilitar  → UC-06 FA2 (ADMIN)
POST   /api/v1/canchas/:id/habilitar     → (ADMIN)
PUT    /api/v1/canchas/:id/tarifa        → FRQ-09 (ADMIN)

# Disponibilidad / Reservas
GET    /api/v1/disponibilidad?fecha=YYYY-MM-DD&deporte=FUTBOL → UC-03 / FRQ-03
POST   /api/v1/reservas                  → UC-04 / FRQ-04 (procesa pago simulado)
POST   /api/v1/reservas/:id/cancelar     → UC-05 / FRQ-06
GET    /api/v1/reservas/mis              → "Mis reservas"
GET    /api/v1/reservas/:id              → detalle

# Reportes (FRQ-10) — todos requieren rol ADMIN
GET    /api/v1/reportes/resumen?desde&hasta
GET    /api/v1/reportes/ocupacion?desde&hasta
GET    /api/v1/reportes/ingresos?desde&hasta
GET    /api/v1/reportes/reservas?desde&hasta&estado&deporte&canchaId&page&pageSize

# Pagos (FRQ-05)
POST   /api/v1/pagos/webhook             → callback público de la pasarela (idempotente)
GET    /api/v1/pagos/info                → diagnóstico del provider activo (ADMIN)

GET    /health                           → health check
```

## 6. Notificaciones (FRQ-07)

| Tipo                          | Disparador                                   | Plantilla                       |
| ----------------------------- | -------------------------------------------- | ------------------------------- |
| `CORREO_CONFIRMACION_REGISTRO`| Tras `POST /auth/register`                   | `templates.bienvenida()`        |
| `ALERTA_BLOQUEO`              | Tras 5 intentos fallidos de login            | `templates.alertaBloqueo()`     |
| `CONFIRMACION_RESERVA`        | Tras crear reserva con pago aprobado         | `templates.confirmacionReserva()` |
| `RECORDATORIO`                | Cron 24h antes del inicio de la reserva      | `templates.recordatorioReserva()` |
| `CANCELACION`                 | Tras cancelar una reserva                    | `templates.cancelacionReserva()`  |

**Modos de operación del mailer:**

- `MAIL_ENABLED=false` (por defecto en dev): el mailer usa `jsonTransport` y solo loguea los correos. Útil para desarrollo sin SMTP.
- `MAIL_ENABLED=true`: usa SMTP real configurado por `MAIL_HOST`, `MAIL_PORT`, `MAIL_USER`, `MAIL_PASSWORD`.

**Tareas programadas (`node-cron`):**

- `CRON_NOTIFICACIONES_PENDIENTES` (default: cada 30s) → despacha correos pendientes.
- `CRON_RECORDATORIOS` (default: cada 15 min) → genera recordatorios 24h antes y marca reservas pasadas como `COMPLETADA`.

## 7. Próximos pasos (pendiente)

- Tests de integración con base de datos en memoria/contenedor.
- Despliegue continuo (CI/CD), monitoreo y métricas (NFR-01, NFR-02).
- Configurar credenciales reales de Wompi/Mercado Pago cuando la cuenta del cliente esté disponible (la integración de código ya está lista, ver [docs/PAGOS.md](./PAGOS.md)).
