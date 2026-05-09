/**
 * Carga y validación de variables de entorno.
 * Cualquier variable faltante o malformada falla aquí, en el arranque.
 */
import 'dotenv/config';
import { z } from 'zod';

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().default(4000),
  API_PREFIX: z.string().default('/api/v1'),

  DATABASE_URL: z.string().min(1, 'DATABASE_URL es requerido'),

  JWT_SECRET: z.string().min(16, 'JWT_SECRET debe tener al menos 16 caracteres'),
  JWT_EXPIRES_IN: z.string().default('24h'),
  BCRYPT_ROUNDS: z.coerce.number().int().min(8).max(15).default(12),

  MAX_LOGIN_ATTEMPTS: z.coerce.number().int().min(1).default(5),
  LOCKOUT_MINUTES: z.coerce.number().int().min(1).default(30),

  CORS_ORIGIN: z.string().default('http://localhost:5173'),

  MIN_RESERVATION_LEAD_HOURS: z.coerce.number().default(2),
  CANCEL_FREE_HOURS: z.coerce.number().default(12),
  MAX_ACTIVE_RESERVATIONS: z.coerce.number().default(3),
  SLOT_DURATION_MIN: z.coerce.number().default(60),
  OPERATING_HOUR_START: z.coerce.number().default(6),
  OPERATING_HOUR_END: z.coerce.number().default(22),

  // Mail (FRQ-07)
  MAIL_ENABLED: z
    .string()
    .default('false')
    .transform((v) => v === 'true' || v === '1'),
  MAIL_HOST: z.string().default('localhost'),
  MAIL_PORT: z.coerce.number().default(587),
  MAIL_SECURE: z
    .string()
    .default('false')
    .transform((v) => v === 'true' || v === '1'),
  MAIL_USER: z.string().default(''),
  MAIL_PASSWORD: z.string().default(''),
  MAIL_FROM: z.string().default('CanchaYa <noreply@canchaya.co>'),

  // Cron
  CRON_ENABLED: z
    .string()
    .default('true')
    .transform((v) => v === 'true' || v === '1'),
  CRON_RECORDATORIOS: z.string().default('0 */15 * * * *'),
  CRON_NOTIFICACIONES_PENDIENTES: z.string().default('*/30 * * * * *'),

  // Pasarela de pago (FRQ-05)
  PAYMENT_PROVIDER: z.enum(['mock', 'wompi', 'mercado_pago']).default('mock'),
  PAYMENT_MOCK_APPROVAL_RATE: z.coerce.number().min(0).max(1).default(0.95),
  WOMPI_BASE_URL: z.string().default('https://sandbox.wompi.co/v1'),
  WOMPI_PUBLIC_KEY: z.string().default(''),
  WOMPI_PRIVATE_KEY: z.string().default(''),
  WOMPI_EVENTS_SECRET: z.string().default(''),
  MP_BASE_URL: z.string().default('https://api.mercadopago.com'),
  MP_ACCESS_TOKEN: z.string().default(''),
  MP_WEBHOOK_URL: z.string().default(''),
});

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
  console.error('❌ Variables de entorno inválidas:');
  console.error(parsed.error.flatten().fieldErrors);
  process.exit(1);
}

export const env = parsed.data;
