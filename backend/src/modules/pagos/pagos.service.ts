/**
 * Servicio de pagos — actualización asíncrona desde webhook.
 *
 * Maneja la confirmación final del pago cuando la pasarela responde
 * por callback (caso típico de Wompi/Mercado Pago en flujos checkout).
 *
 * Es idempotente: aplicar el mismo evento varias veces no cambia el estado.
 */
import { EstadoPago, EstadoReserva } from '@prisma/client';
import { prisma } from '../../config/prisma';
import type { WebhookEvent } from './gateway.types';

export async function aplicarEventoPago(evt: WebhookEvent) {
  if (!evt.referenciaExterna) return { ok: false, motivo: 'sin referencia' };

  const pago = await prisma.pago.findFirst({
    where: { referenciaExterna: evt.referenciaExterna },
    include: { reserva: { include: { cancha: true, usuario: true } } },
  });

  if (!pago) {
    return { ok: false, motivo: 'pago no encontrado' };
  }

  // Idempotencia: si ya está en el estado final, no hacer nada
  const yaResuelto =
    (evt.estado === 'APROBADO' && pago.estado === EstadoPago.APROBADO) ||
    (evt.estado === 'RECHAZADO' && pago.estado === EstadoPago.RECHAZADO);
  if (yaResuelto) return { ok: true, motivo: 'idempotente' };

  if (evt.estado === 'APROBADO') {
    await prisma.$transaction(async (tx) => {
      await tx.pago.update({
        where: { id: pago.id },
        data: { estado: EstadoPago.APROBADO, procesadoEn: new Date() },
      });
      await tx.reserva.update({
        where: { id: pago.reservaId },
        data: { estado: EstadoReserva.CONFIRMADA },
      });
      await tx.notificacion.create({
        data: {
          usuarioId: pago.reserva.usuarioId,
          reservaId: pago.reservaId,
          tipo: 'CONFIRMACION_RESERVA',
          asunto: `Reserva confirmada · ${pago.reserva.codigo}`,
          mensaje: `Tu reserva en ${pago.reserva.cancha.nombre} fue confirmada tras la aprobación del pago.`,
        },
      });
    });
    return { ok: true, motivo: 'reserva confirmada' };
  }

  if (evt.estado === 'RECHAZADO') {
    await prisma.pago.update({
      where: { id: pago.id },
      data: { estado: EstadoPago.RECHAZADO, procesadoEn: new Date() },
    });
    return { ok: true, motivo: 'pago rechazado' };
  }

  // PENDIENTE → no hace falta cambiar nada
  return { ok: true, motivo: 'pendiente, sin cambios' };
}
