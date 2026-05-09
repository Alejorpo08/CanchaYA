/**
 * Servicio de notificaciones — FRQ-07.
 *
 *   • dispatcher(): toma notificaciones pendientes (enviada=false)
 *     y las envía por correo según su tipo, marcándolas como enviadas.
 *   • Funciones helpers para crear notificaciones desde otros módulos.
 */
import { Notificacion, TipoNotificacion } from '@prisma/client';
import { prisma } from '../../config/prisma';
import { sendMail } from './mailer';
import * as templates from './templates';
import { formatCOP, formatDeporteEs, formatFechaEs, formatRangoHoras } from './format';
import { env } from '../../config/env';

/**
 * Procesa todas las notificaciones pendientes (enviada=false).
 * Llamado periódicamente por el scheduler.
 */
export async function dispatchPendientes(limit = 50) {
  const pendientes = await prisma.notificacion.findMany({
    where: { enviada: false },
    include: {
      usuario: true,
      reserva: { include: { cancha: true } },
    },
    take: limit,
    orderBy: { createdAt: 'asc' },
  });

  if (pendientes.length === 0) return { procesadas: 0 };

  let exitosas = 0;
  for (const n of pendientes) {
    try {
      await enviarNotificacion(n);
      await prisma.notificacion.update({
        where: { id: n.id },
        data: { enviada: true, enviadaEn: new Date() },
      });
      exitosas++;
    } catch (err) {
      console.error(`Error enviando notificación ${n.id}:`, err);
    }
  }

  return { procesadas: pendientes.length, exitosas };
}

type NotificacionConRelaciones = Notificacion & {
  usuario: { nombre: string; correo: string };
  reserva:
    | (Notificacion['reservaId'] extends string
        ? { codigo: string; fecha: Date; horaInicio: number; horaFin: number; tarifa: { toString(): string }; cancha: { nombre: string; deporte: string } }
        : null)
    | null;
};

async function enviarNotificacion(n: NotificacionConRelaciones) {
  const baseProps = { nombre: n.usuario.nombre };
  let html: string;

  switch (n.tipo) {
    case TipoNotificacion.CORREO_CONFIRMACION_REGISTRO:
      html = templates.bienvenida(baseProps);
      break;

    case TipoNotificacion.ALERTA_BLOQUEO:
      html = templates.alertaBloqueo({ ...baseProps, minutos: env.LOCKOUT_MINUTES });
      break;

    case TipoNotificacion.CONFIRMACION_RESERVA:
    case TipoNotificacion.RECORDATORIO:
    case TipoNotificacion.CANCELACION: {
      if (!n.reserva) {
        // Sin reserva asociada → fallback al mensaje crudo
        html = `<p>${n.mensaje}</p>`;
        break;
      }
      const reservaProps = {
        ...baseProps,
        codigo: n.reserva.codigo,
        cancha: n.reserva.cancha.nombre,
        deporte: formatDeporteEs(n.reserva.cancha.deporte),
        fecha: formatFechaEs(n.reserva.fecha),
        horario: formatRangoHoras(n.reserva.horaInicio, n.reserva.horaFin),
        tarifa: formatCOP(Number(n.reserva.tarifa)),
      };
      if (n.tipo === TipoNotificacion.CONFIRMACION_RESERVA) {
        html = templates.confirmacionReserva(reservaProps);
      } else if (n.tipo === TipoNotificacion.RECORDATORIO) {
        html = templates.recordatorioReserva(reservaProps);
      } else {
        // Si el mensaje contiene "reembolso correspondiente", aplica reembolso
        const aplicaReembolso = /reembolso correspondiente/i.test(n.mensaje);
        html = templates.cancelacionReserva({ ...reservaProps, aplicaReembolso });
      }
      break;
    }

    default:
      html = `<p>${n.mensaje}</p>`;
  }

  await sendMail({
    to: n.usuario.correo,
    subject: n.asunto,
    html,
  });
}
