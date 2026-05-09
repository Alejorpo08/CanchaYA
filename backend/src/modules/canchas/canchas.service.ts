/**
 * Lógica de gestión de canchas — UC-06 (FRQ-08, FRQ-09).
 *
 * Reglas implementadas:
 *   • Paso 6 del flujo principal: nombre único.
 *   • FE1 (deshabilitar): no permite si hay reservas activas futuras.
 *   • Crea horarios estándar (BR-05, BR-06) al crear una cancha.
 */
import { Deporte, EstadoCancha, EstadoReserva } from '@prisma/client';
import { prisma } from '../../config/prisma';
import { env } from '../../config/env';
import { HttpError } from '../../utils/httpError';
import { CreateCanchaInput, UpdateCanchaInput } from './canchas.dto';

export async function listCanchas(filtros: {
  deporte?: Deporte;
  estado?: EstadoCancha;
}) {
  return prisma.cancha.findMany({
    where: {
      ...(filtros.deporte ? { deporte: filtros.deporte } : {}),
      ...(filtros.estado ? { estado: filtros.estado } : {}),
    },
    orderBy: [{ deporte: 'asc' }, { nombre: 'asc' }],
  });
}

export async function getCancha(id: string) {
  const cancha = await prisma.cancha.findUnique({
    where: { id },
    include: {
      horarios: { orderBy: [{ diaSemana: 'asc' }, { horaInicio: 'asc' }] },
    },
  });
  if (!cancha) throw HttpError.notFound('Cancha no encontrada');
  return cancha;
}

export async function createCancha(input: CreateCanchaInput) {
  // Paso 6: nombre único
  const existing = await prisma.cancha.findUnique({ where: { nombre: input.nombre } });
  if (existing) {
    throw HttpError.conflict('Ya existe una cancha con ese nombre');
  }

  const cancha = await prisma.cancha.create({
    data: {
      nombre: input.nombre,
      deporte: input.deporte,
      capacidad: input.capacidad,
      tarifaHora: input.tarifaHora,
      descripcion: input.descripcion,
      fotoUrl: input.fotoUrl,
    },
  });

  // Crear horarios estándar (BR-05, BR-06): L–D, hora a hora desde OPERATING_HOUR_START a OPERATING_HOUR_END
  const horarios = [];
  for (let dia = 0; dia < 7; dia++) {
    for (let hora = env.OPERATING_HOUR_START; hora < env.OPERATING_HOUR_END; hora++) {
      horarios.push({
        canchaId: cancha.id,
        diaSemana: dia,
        horaInicio: hora,
        horaFin: hora + 1,
        tarifa: input.tarifaHora,
      });
    }
  }
  await prisma.horario.createMany({ data: horarios });

  return cancha;
}

export async function updateCancha(id: string, input: UpdateCanchaInput) {
  await getCancha(id); // garantiza existencia

  if (input.nombre) {
    const dup = await prisma.cancha.findFirst({
      where: { nombre: input.nombre, NOT: { id } },
    });
    if (dup) throw HttpError.conflict('Ya existe una cancha con ese nombre');
  }

  return prisma.cancha.update({
    where: { id },
    data: input,
  });
}

/**
 * UC-06 FA2 — Deshabilitar cancha.
 * FE1: no se permite si tiene reservas activas futuras.
 */
export async function deshabilitarCancha(id: string) {
  await getCancha(id);

  const reservasActivas = await prisma.reserva.count({
    where: {
      canchaId: id,
      estado: EstadoReserva.CONFIRMADA,
      fecha: { gte: new Date() },
    },
  });

  if (reservasActivas > 0) {
    throw HttpError.conflict(
      'No es posible deshabilitar la cancha: tiene reservas activas futuras'
    );
  }

  return prisma.cancha.update({
    where: { id },
    data: { estado: EstadoCancha.DESHABILITADA },
  });
}

export async function habilitarCancha(id: string) {
  await getCancha(id);
  return prisma.cancha.update({
    where: { id },
    data: { estado: EstadoCancha.HABILITADA },
  });
}

/**
 * FRQ-09 — Configurar tarifa específica para una franja horaria de una cancha.
 */
export async function actualizarTarifaFranja(params: {
  canchaId: string;
  diaSemana: number;
  horaInicio: number;
  tarifa: number;
}) {
  await getCancha(params.canchaId);
  return prisma.horario.upsert({
    where: {
      canchaId_diaSemana_horaInicio: {
        canchaId: params.canchaId,
        diaSemana: params.diaSemana,
        horaInicio: params.horaInicio,
      },
    },
    update: { tarifa: params.tarifa },
    create: {
      canchaId: params.canchaId,
      diaSemana: params.diaSemana,
      horaInicio: params.horaInicio,
      horaFin: params.horaInicio + 1,
      tarifa: params.tarifa,
    },
  });
}
