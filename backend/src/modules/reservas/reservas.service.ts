/**
 * UC-04 — Crear reserva (FRQ-04)
 * UC-05 — Cancelar reserva (FRQ-06)
 *
 * Reglas de negocio implementadas:
 *   BR-01 Reserva con ≥2h de anticipación
 *   BR-02 Cancelación gratuita ≥12h antes; después no hay reembolso
 *   BR-03 Máximo 3 reservas activas por usuario
 *   BR-04 Pago obligatorio (la reserva se crea PENDIENTE_PAGO y se confirma tras pago aprobado)
 *   BR-05 Horario de operación 6:00 a.m. – 10:00 p.m.
 *   BR-06 Franja fija de 1 hora
 *
 * También integra (de forma simulada) la pasarela de pago — UC-04 paso 5–7.
 * En el Hito 3 esta integración pasa a un proveedor real (Wompi/Mercado Pago).
 */
import {
  EstadoCancha,
  EstadoPago,
  EstadoReserva,
  Prisma,
} from '@prisma/client';
import { randomBytes } from 'crypto';
import { prisma } from '../../config/prisma';
import { env } from '../../config/env';
import { HttpError } from '../../utils/httpError';
import { CrearReservaInput } from './reservas.dto';
import {
  aplicaReembolso,
  cumpleAnticipacion,
  dentroHorarioOperacion,
  fechaHoraColombia,
  permiteNuevaReserva,
  type PolicyConfig,
} from './reservas.policies';
import { getPaymentGateway } from '../pagos/gateway.factory';

const policyConfig: PolicyConfig = {
  minLeadHours: env.MIN_RESERVATION_LEAD_HOURS,
  cancelFreeHours: env.CANCEL_FREE_HOURS,
  maxActiveReservations: env.MAX_ACTIVE_RESERVATIONS,
  operatingHourStart: env.OPERATING_HOUR_START,
  operatingHourEnd: env.OPERATING_HOUR_END,
  slotDurationMin: env.SLOT_DURATION_MIN,
};

function generarCodigoReserva(): string {
  // CY-XXXXXX (6 hex)
  return `CY-${randomBytes(3).toString('hex').toUpperCase()}`;
}

/* ===========================================================
 *  UC-04 — Crear reserva
 * =========================================================== */
export async function crearReserva(usuarioId: string, input: CrearReservaInput) {
  // BR-05 — horario de operación
  if (!dentroHorarioOperacion(input.horaInicio, policyConfig)) {
    throw HttpError.badRequest(
      `Las reservas solo se aceptan entre las ${env.OPERATING_HOUR_START}:00 y las ${env.OPERATING_HOUR_END}:00`
    );
  }

  // BR-01 — anticipación mínima
  if (!cumpleAnticipacion(input.fecha, input.horaInicio, policyConfig)) {
    throw HttpError.badRequest(
      `Las reservas deben hacerse con al menos ${env.MIN_RESERVATION_LEAD_HOURS} horas de anticipación`
    );
  }

  // FE1 (UC-04) — BR-03 máximo 3 activas
  const activas = await prisma.reserva.count({
    where: {
      usuarioId,
      estado: { in: [EstadoReserva.CONFIRMADA, EstadoReserva.PENDIENTE_PAGO] },
      fecha: { gte: new Date(new Date().toISOString().slice(0, 10)) },
    },
  });
  if (!permiteNuevaReserva(activas, policyConfig)) {
    throw HttpError.conflict(
      `Has alcanzado el límite de ${env.MAX_ACTIVE_RESERVATIONS} reservas activas`
    );
  }

  // Validar cancha + horario + tarifa
  const cancha = await prisma.cancha.findUnique({
    where: { id: input.canchaId },
  });
  if (!cancha) throw HttpError.notFound('Cancha no encontrada');
  if (cancha.estado !== EstadoCancha.HABILITADA) {
    throw HttpError.conflict('La cancha está deshabilitada');
  }

  // Calcular día de la semana de la fecha (UTC, BR-05)
  const fechaUTC = new Date(`${input.fecha}T00:00:00.000Z`);
  const diaSemana = fechaUTC.getUTCDay();
  const horario = await prisma.horario.findUnique({
    where: {
      canchaId_diaSemana_horaInicio: {
        canchaId: input.canchaId,
        diaSemana,
        horaInicio: input.horaInicio,
      },
    },
  });
  if (!horario || !horario.activo) {
    throw HttpError.conflict('No existe horario operativo para esa franja');
  }

  // Crear reserva + pago en transacción.
  // Aprovechamos el unique (canchaId, fecha, horaInicio) para evitar doble reserva.
  let reservaId: string;
  let codigo: string;
  let pagoId: string;
  try {
    const result = await prisma.$transaction(async (tx) => {
      codigo = generarCodigoReserva();
      const reserva = await tx.reserva.create({
        data: {
          codigo,
          usuarioId,
          canchaId: input.canchaId,
          fecha: fechaUTC,
          horaInicio: input.horaInicio,
          horaFin: input.horaInicio + 1, // BR-06
          tarifa: horario.tarifa,
          estado: EstadoReserva.PENDIENTE_PAGO,
        },
      });
      const pago = await tx.pago.create({
        data: {
          reservaId: reserva.id,
          monto: horario.tarifa,
          metodo: input.metodoPago,
          estado: EstadoPago.PENDIENTE,
        },
      });
      return { reserva, pago };
    });
    reservaId = result.reserva.id;
    pagoId = result.pago.id;
  } catch (err) {
    if (
      err instanceof Prisma.PrismaClientKnownRequestError &&
      err.code === 'P2002'
    ) {
      throw HttpError.conflict('Esa franja ya fue reservada por otro usuario');
    }
    throw err;
  }

  // Cargar usuario para datos del cliente
  const usuario = await prisma.usuario.findUniqueOrThrow({
    where: { id: usuarioId },
    select: { nombre: true, correo: true, telefono: true },
  });

  // Procesar el cobro con la pasarela activa (Mock/Wompi/MercadoPago).
  // El factory garantiza un gateway funcional incluso si el provider real
  // está mal configurado (fallback automático a Mock).
  const gateway = getPaymentGateway();
  const charge = await gateway.charge({
    monto: Number(horario.tarifa),
    metodo: input.metodoPago,
    referenciaInterna: codigo!,
    descripcion: `Reserva ${codigo} · ${input.fecha} ${input.horaInicio}:00`,
    cliente: {
      nombre: usuario.nombre,
      correo: usuario.correo,
      telefono: usuario.telefono,
    },
  });

  if (charge.estado === 'RECHAZADO') {
    // FA1 — pago rechazado: se conserva la reserva en PENDIENTE_PAGO; el usuario podrá reintentar.
    await prisma.pago.update({
      where: { id: pagoId },
      data: {
        estado: EstadoPago.RECHAZADO,
        referenciaExterna: charge.referenciaExterna,
        procesadoEn: new Date(),
      },
    });
    throw HttpError.badRequest(
      charge.mensaje ?? 'Pago rechazado por la pasarela. Intenta con otro método de pago.'
    );
  }

  // PENDIENTE (pasarelas reales con webhook) o APROBADO (mock)
  const estadoPagoFinal =
    charge.estado === 'APROBADO' ? EstadoPago.APROBADO : EstadoPago.PENDIENTE;
  const estadoReservaFinal =
    charge.estado === 'APROBADO' ? EstadoReserva.CONFIRMADA : EstadoReserva.PENDIENTE_PAGO;

  const final = await prisma.$transaction(async (tx) => {
    await tx.pago.update({
      where: { id: pagoId },
      data: {
        estado: estadoPagoFinal,
        referenciaExterna: charge.referenciaExterna,
        procesadoEn: new Date(),
      },
    });
    return tx.reserva.update({
      where: { id: reservaId },
      data: { estado: estadoReservaFinal },
      include: { cancha: true, pagos: true },
    });
  });

  // FRQ-07 — notificación. Si está pendiente de webhook, no enviamos confirmación aún.
  if (charge.estado === 'APROBADO') {
    await prisma.notificacion.create({
      data: {
        usuarioId,
        reservaId: final.id,
        tipo: 'CONFIRMACION_RESERVA',
        asunto: `Reserva confirmada · ${final.codigo}`,
        mensaje: `Tu reserva en ${final.cancha.nombre} para el ${input.fecha} a las ${input.horaInicio}:00 está confirmada.`,
      },
    });
  }

  return final;
}

/* ===========================================================
 *  UC-05 — Cancelar reserva
 * =========================================================== */
export async function cancelarReserva(usuarioId: string, reservaId: string) {
  const reserva = await prisma.reserva.findUnique({
    where: { id: reservaId },
    include: { pagos: true, cancha: true },
  });
  if (!reserva) throw HttpError.notFound('Reserva no encontrada');
  if (reserva.usuarioId !== usuarioId) throw HttpError.forbidden();

  if (reserva.estado === EstadoReserva.CANCELADA) {
    throw HttpError.conflict('La reserva ya fue cancelada');
  }
  if (reserva.estado === EstadoReserva.COMPLETADA) {
    throw HttpError.conflict('No es posible cancelar una reserva ya completada');
  }

  // FE1 — fecha/hora ya pasaron
  const inicio = fechaHoraColombia(
    reserva.fecha.toISOString().slice(0, 10),
    reserva.horaInicio
  );
  if (inicio.getTime() <= Date.now()) {
    throw HttpError.conflict(
      'No es posible cancelar una reserva cuyo horario ya transcurrió'
    );
  }

  // BR-02 — política de cancelación
  const reembolso = aplicaReembolso(
    reserva.fecha.toISOString().slice(0, 10),
    reserva.horaInicio,
    policyConfig
  );

  const pagoAprobado = reserva.pagos.find(
    (p) => p.estado === EstadoPago.APROBADO
  );

  // Procesar reembolso a través de la pasarela activa (si aplica).
  // Si la pasarela falla o rechaza, la reserva igual se cancela y el reembolso
  // queda como PENDIENTE para reintento manual — no bloqueamos al usuario.
  let reembolsoEjecutado = false;
  if (reembolso && pagoAprobado && pagoAprobado.referenciaExterna) {
    try {
      const gateway = getPaymentGateway();
      const refundResult = await gateway.refund({
        referenciaExterna: pagoAprobado.referenciaExterna,
        monto: Number(pagoAprobado.monto),
      });
      reembolsoEjecutado = refundResult.estado === 'REEMBOLSADO';
    } catch (err) {
      console.error('Error en reembolso (continuando con cancelación):', err);
    }
  }

  const actualizada = await prisma.$transaction(async (tx) => {
    if (reembolso && pagoAprobado) {
      await tx.pago.update({
        where: { id: pagoAprobado.id },
        data: {
          estado: reembolsoEjecutado ? EstadoPago.REEMBOLSADO : EstadoPago.PENDIENTE,
        },
      });
    }
    return tx.reserva.update({
      where: { id: reservaId },
      data: {
        estado: EstadoReserva.CANCELADA,
        canceladaEn: new Date(),
      },
      include: { cancha: true, pagos: true },
    });
  });

  await prisma.notificacion.create({
    data: {
      usuarioId,
      reservaId,
      tipo: 'CANCELACION',
      asunto: `Reserva cancelada · ${actualizada.codigo}`,
      mensaje: reembolso
        ? 'Tu reserva fue cancelada y se procesó el reembolso correspondiente.'
        : 'Tu reserva fue cancelada. Por política de cancelación, no aplica reembolso.',
    },
  });

  return {
    reserva: actualizada,
    aplicaReembolso: reembolso,
  };
}

/* ===========================================================
 *  Listados
 * =========================================================== */
export async function listarMisReservas(
  usuarioId: string,
  filtros: { estado?: EstadoReserva }
) {
  return prisma.reserva.findMany({
    where: {
      usuarioId,
      ...(filtros.estado ? { estado: filtros.estado } : {}),
    },
    include: { cancha: true, pagos: true },
    orderBy: [{ fecha: 'desc' }, { horaInicio: 'desc' }],
  });
}

export async function getReserva(usuarioId: string, reservaId: string) {
  const r = await prisma.reserva.findUnique({
    where: { id: reservaId },
    include: { cancha: true, pagos: true },
  });
  if (!r) throw HttpError.notFound('Reserva no encontrada');
  if (r.usuarioId !== usuarioId) throw HttpError.forbidden();
  return r;
}
