/**
 * Scheduler de tareas periódicas (node-cron).
 *
 *   • Cada CRON_NOTIFICACIONES_PENDIENTES → despacha correos pendientes.
 *   • Cada CRON_RECORDATORIOS → genera recordatorios 24h antes
 *     y marca reservas pasadas como COMPLETADA.
 *
 * Se inicia desde server.ts cuando CRON_ENABLED=true.
 */
import cron from 'node-cron';
import { env } from '../../config/env';
import { dispatchPendientes } from './notificaciones.service';
import {
  generarRecordatorios24h,
  marcarReservasCompletadas,
} from './recordatorios.service';

let started = false;

export function startScheduler() {
  if (!env.CRON_ENABLED || started) return;
  started = true;

  // Despacho de notificaciones pendientes
  if (cron.validate(env.CRON_NOTIFICACIONES_PENDIENTES)) {
    cron.schedule(env.CRON_NOTIFICACIONES_PENDIENTES, async () => {
      try {
        const r = await dispatchPendientes();
        if (r.procesadas > 0) {
          console.log(
            `📨 Notificaciones procesadas: ${r.exitosas}/${r.procesadas}`
          );
        }
      } catch (err) {
        console.error('Error en dispatch de notificaciones:', err);
      }
    });
  } else {
    console.warn(`⚠️ CRON_NOTIFICACIONES_PENDIENTES inválido: ${env.CRON_NOTIFICACIONES_PENDIENTES}`);
  }

  // Recordatorios + marcado de reservas completadas
  if (cron.validate(env.CRON_RECORDATORIOS)) {
    cron.schedule(env.CRON_RECORDATORIOS, async () => {
      try {
        const recordados = await generarRecordatorios24h();
        const completadas = await marcarReservasCompletadas();
        if (recordados.creados > 0 || completadas.actualizadas > 0) {
          console.log(
            `⏰ Cron: recordatorios=${recordados.creados} · completadas=${completadas.actualizadas}`
          );
        }
      } catch (err) {
        console.error('Error en cron de recordatorios:', err);
      }
    });
  } else {
    console.warn(`⚠️ CRON_RECORDATORIOS inválido: ${env.CRON_RECORDATORIOS}`);
  }

  console.log('🕒 Scheduler iniciado');
}
