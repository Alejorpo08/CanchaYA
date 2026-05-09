/**
 * UC-03 — Consultar disponibilidad de canchas (FRQ-03).
 *
 * Cruza:
 *   • Canchas habilitadas (filtradas por deporte si aplica).
 *   • Horarios definidos por cancha para el día de la semana solicitado (BR-05).
 *   • Reservas existentes que ocupan esa franja (estado CONFIRMADA o PENDIENTE_PAGO).
 *
 * Devuelve para cada cancha la lista de franjas con su tarifa y estado:
 *   "DISPONIBLE" | "OCUPADA" | "FUERA_DE_HORARIO"
 */
import { Deporte, EstadoCancha, EstadoReserva } from '@prisma/client';
import { prisma } from '../../config/prisma';
import { env } from '../../config/env';

export type EstadoFranja = 'DISPONIBLE' | 'OCUPADA' | 'FUERA_DE_HORARIO';

export interface FranjaDisponibilidad {
  horaInicio: number;
  horaFin: number;
  tarifa: number;
  estado: EstadoFranja;
}

export interface CanchaDisponibilidad {
  canchaId: string;
  nombre: string;
  deporte: Deporte;
  capacidad: number;
  fotoUrl: string | null;
  franjas: FranjaDisponibilidad[];
}

/**
 * Convierte una fecha a su día de la semana (0=Dom, 6=Sáb), independiente de zona horaria
 * usando los componentes UTC de la fecha de calendario solicitada.
 */
function diaSemanaDe(fecha: Date): number {
  return fecha.getUTCDay();
}

export async function consultarDisponibilidad(filtros: {
  deporte?: Deporte;
  fecha: Date;
  horaInicio?: number; // si se pasa, se filtran solo esas franjas
}): Promise<CanchaDisponibilidad[]> {
  const dia = diaSemanaDe(filtros.fecha);

  // Canchas habilitadas (con su deporte)
  const canchas = await prisma.cancha.findMany({
    where: {
      estado: EstadoCancha.HABILITADA,
      ...(filtros.deporte ? { deporte: filtros.deporte } : {}),
    },
    include: {
      horarios: {
        where: {
          diaSemana: dia,
          activo: true,
          ...(filtros.horaInicio !== undefined ? { horaInicio: filtros.horaInicio } : {}),
        },
        orderBy: { horaInicio: 'asc' },
      },
    },
    orderBy: [{ deporte: 'asc' }, { nombre: 'asc' }],
  });

  // Reservas que ocupan slots para esa fecha (no canceladas)
  const reservas = await prisma.reserva.findMany({
    where: {
      fecha: filtros.fecha,
      canchaId: { in: canchas.map((c) => c.id) },
      estado: { in: [EstadoReserva.CONFIRMADA, EstadoReserva.PENDIENTE_PAGO] },
    },
    select: { canchaId: true, horaInicio: true },
  });

  const ocupados = new Set(
    reservas.map((r) => `${r.canchaId}:${r.horaInicio}`)
  );

  return canchas.map((c) => {
    const franjas: FranjaDisponibilidad[] = [];
    for (
      let h = env.OPERATING_HOUR_START;
      h < env.OPERATING_HOUR_END;
      h++
    ) {
      const horario = c.horarios.find((x) => x.horaInicio === h);
      if (!horario) {
        franjas.push({
          horaInicio: h,
          horaFin: h + 1,
          tarifa: Number(c.tarifaHora),
          estado: 'FUERA_DE_HORARIO',
        });
        continue;
      }
      const estado: EstadoFranja = ocupados.has(`${c.id}:${h}`)
        ? 'OCUPADA'
        : 'DISPONIBLE';
      franjas.push({
        horaInicio: h,
        horaFin: h + 1,
        tarifa: Number(horario.tarifa),
        estado,
      });
    }

    return {
      canchaId: c.id,
      nombre: c.nombre,
      deporte: c.deporte,
      capacidad: c.capacidad,
      fotoUrl: c.fotoUrl,
      franjas,
    };
  });
}
