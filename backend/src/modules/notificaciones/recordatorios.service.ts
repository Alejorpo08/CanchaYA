/**
 * Recordatorios automáticos 24h antes — FRQ-07.
 *
 * Lógica:
 *   • Encuentra reservas CONFIRMADAS cuyo inicio esté entre +23h y +25h desde ahora
 *     y para las que aún no se haya creado un recordatorio.
 *   • Crea la notificación de tipo RECORDATORIO. El dispatcher la enviará por correo.
 *
 * Adicional:
 *   • Marca como COMPLETADA cualquier reserva CONFIRMADA cuya hora de fin ya pasó.
 */
import { EstadoReserva, TipoNotificacion } from '@prisma/client';
import { prisma } from '../../config/prisma';

const HORA_MS = 3_600_000;

/**
 * Convierte una reserva (fecha + horaInicio en hora local Colombia)
 * a un Date UTC equivalente.
 */
function inicioReservaUTC(fecha: Date, horaInicio: number): Date {
  // fecha viene como medianoche UTC del día solicitado
  const utc = new Date(fecha);
  utc.setUTCHours(horaInicio + 5, 0, 0, 0); // Colombia = UTC-5
  return utc;
}

export async function generarRecordatorios24h() {
  const ahora = Date.now();
  const desde = new Date(ahora + 23 * HORA_MS);
  const hasta = new Date(ahora + 25 * HORA_MS);

  // Cargar reservas confirmadas con fecha en el rango aproximado de mañana
  const candidatas = await prisma.reserva.findMany({
    where: {
      estado: EstadoReserva.CONFIRMADA,
      fecha: {
        gte: new Date(desde.toISOString().slice(0, 10)),
        lte: new Date(hasta.toISOString().slice(0, 10)),
      },
    },
    include: {
      notificaciones: {
        where: { tipo: TipoNotificacion.RECORDATORIO },
        select: { id: true },
      },
      cancha: { select: { nombre: true } },
    },
  });

  let creados = 0;
  for (const r of candidatas) {
    if (r.notificaciones.length > 0) continue; // ya tiene recordatorio
    const inicio = inicioReservaUTC(r.fecha, r.horaInicio).getTime();
    if (inicio < desde.getTime() || inicio > hasta.getTime()) continue;

    await prisma.notificacion.create({
      data: {
        usuarioId: r.usuarioId,
        reservaId: r.id,
        tipo: TipoNotificacion.RECORDATORIO,
        asunto: `Recordatorio · ${r.codigo}`,
        mensaje: `Tu reserva en ${r.cancha.nombre} es mañana a las ${r.horaInicio}:00.`,
      },
    });
    creados++;
  }

  return { revisadas: candidatas.length, creados };
}

/**
 * Marca como COMPLETADA cualquier reserva CONFIRMADA cuya hora de fin ya pasó.
 * Esto libera el conteo de "reservas activas" del usuario y mantiene
 * el dashboard consistente.
 */
export async function marcarReservasCompletadas() {
  const ahora = new Date();

  // Lista candidatos del día actual y anteriores
  const candidatas = await prisma.reserva.findMany({
    where: {
      estado: EstadoReserva.CONFIRMADA,
      fecha: { lte: ahora },
    },
    select: { id: true, fecha: true, horaFin: true },
  });

  let actualizadas = 0;
  for (const r of candidatas) {
    const fin = inicioReservaUTC(r.fecha, r.horaFin).getTime();
    if (fin < ahora.getTime()) {
      await prisma.reserva.update({
        where: { id: r.id },
        data: { estado: EstadoReserva.COMPLETADA },
      });
      actualizadas++;
    }
  }
  return { actualizadas };
}
