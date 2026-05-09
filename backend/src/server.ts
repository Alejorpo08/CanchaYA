/**
 * Punto de entrada del servidor.
 */
import app from './app';
import { env } from './config/env';
import { prisma } from './config/prisma';
import { startScheduler } from './modules/notificaciones/scheduler';
import { verifyMailer } from './modules/notificaciones/mailer';
import { getPaymentGateway } from './modules/pagos/gateway.factory';

async function main() {
  // Validar conexión a BD antes de aceptar tráfico
  try {
    await prisma.$connect();
    console.log('🗄️  Conectado a PostgreSQL');
  } catch (err) {
    console.error('❌ No fue posible conectar a la base de datos:', err);
    process.exit(1);
  }

  // Verificación opcional del mailer
  const mailerOk = await verifyMailer();
  console.log(
    `✉️  Mailer ${env.MAIL_ENABLED ? 'activado' : 'en modo dry-run'} ${
      mailerOk ? '✓' : '⚠️ no se pudo conectar'
    }`
  );

  // Tareas programadas (recordatorios + dispatcher)
  startScheduler();

  // Provider de pagos activo
  const gateway = getPaymentGateway();
  console.log(
    `💳 Pasarela: ${gateway.name} ${gateway.available() ? '✓' : '⚠️ no disponible (fallback Mock)'}`
  );

  app.listen(env.PORT, () => {
    console.log('🚀 CanchaYa API iniciada');
    console.log(`   ▸ Entorno : ${env.NODE_ENV}`);
    console.log(`   ▸ URL     : http://localhost:${env.PORT}${env.API_PREFIX}`);
    console.log(`   ▸ Health  : http://localhost:${env.PORT}/health`);
  });
}

main();

// Cierre limpio
process.on('SIGINT', async () => {
  await prisma.$disconnect();
  process.exit(0);
});
process.on('SIGTERM', async () => {
  await prisma.$disconnect();
  process.exit(0);
});
