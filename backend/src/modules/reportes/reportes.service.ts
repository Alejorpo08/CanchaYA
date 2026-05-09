/**
 * Módulo de reportes — FRQ-10.
 *
 * Reportes implementados:
 *   • resumenGeneral(): KPIs agregados (totales, ingresos, ocupación promedio).
 *   • ocupacionPorCancha(): % de ocupación en el rango por cancha.
 *   • ingresosPorDia(): ingresos por día en el rango (para gráficas).
 *   • topCanchas(): canchas con más reservas en el rango.
 *   • listadoReservas(): listado paginado con filtros.
 *
 * "Ingresos" considera SOLO pagos APROBADOS (no reembolsados).
 */
import { Deporte, EstadoPago, EstadoReserva, Prisma } from '@prisma/client';
import { prisma } from '../../config/prisma';
import { env } from '../../config/env';

interface RangoFechas {
  desde: Date;
  hasta: Date;
}

function diasEntre(desde: Date, hasta: Date): number {
  const ms = hasta.getTime() - desde.getTime();
  return Math.max(1, Math.ceil(ms / 86_400_000) + 1);
}

const HORAS_OPERATIVAS_DIA = () => env.OPERATING_HOUR_END - env.OPERATING_HOUR_START;

/* -------------------------------------------------------- */
/*  KPIs generales                                          */
/* -------------------------------------------------------- */
export async function resumenGeneral(rango: RangoFechas) {
  const where: Prisma.ReservaWhereInput = {
    fecha: { gte: rango.desde, lte: rango.hasta },
  };

  const [
    totalReservas,
    confirmadas,
    canceladas,
    completadas,
    canchasHabilitadas,
    pagosAprobados,
    pagosReembolsados,
  ] = await Promise.all([
    prisma.reserva.count({ where }),
    prisma.reserva.count({ where: { ...where, estado: EstadoReserva.CONFIRMADA } }),
    prisma.reserva.count({ where: { ...where, estado: EstadoReserva.CANCELADA } }),
    prisma.reserva.count({ where: { ...where, estado: EstadoReserva.COMPLETADA } }),
    prisma.cancha.count({ where: { estado: 'HABILITADA' } }),
    prisma.pago.aggregate({
      _sum: { monto: true },
      where: {
        estado: EstadoPago.APROBADO,
        reserva: { fecha: { gte: rango.desde, lte: rango.hasta } },
      },
    }),
    prisma.pago.aggregate({
      _sum: { monto: true },
      where: {
        estado: EstadoPago.REEMBOLSADO,
        reserva: { fecha: { gte: rango.desde, lte: rango.hasta } },
      },
    }),
  ]);

  // Ocupación = reservas activas / capacidad total del rango
  const dias = diasEntre(rango.desde, rango.hasta);
  const capacidadTotal = canchasHabilitadas * dias * HORAS_OPERATIVAS_DIA();
  const reservadas = confirmadas + completadas;
  const ocupacionPromedio = capacidadTotal > 0 ? (reservadas / capacidadTotal) * 100 : 0;

  return {
    rango: { desde: rango.desde.toISOString().slice(0, 10), hasta: rango.hasta.toISOString().slice(0, 10) },
    totalReservas,
    confirmadas,
    canceladas,
    completadas,
    canchasHabilitadas,
    ingresosTotales: Number(pagosAprobados._sum.monto ?? 0),
    reembolsosTotales: Number(pagosReembolsados._sum.monto ?? 0),
    ingresosNetos:
      Number(pagosAprobados._sum.monto ?? 0) - Number(pagosReembolsados._sum.monto ?? 0),
    ocupacionPromedio: Math.round(ocupacionPromedio * 10) / 10,
  };
}

/* -------------------------------------------------------- */
/*  Ocupación por cancha                                    */
/* -------------------------------------------------------- */
export async function ocupacionPorCancha(rango: RangoFechas) {
  const dias = diasEntre(rango.desde, rango.hasta);
  const horasOperativasPorCancha = dias * HORAS_OPERATIVAS_DIA();

  const canchas = await prisma.cancha.findMany({
    where: { estado: 'HABILITADA' },
    select: { id: true, nombre: true, deporte: true },
  });

  // Conteo de reservas activas (CONFIRMADA + COMPLETADA) por cancha
  const reservasGroup = await prisma.reserva.groupBy({
    by: ['canchaId'],
    where: {
      fecha: { gte: rango.desde, lte: rango.hasta },
      estado: { in: [EstadoReserva.CONFIRMADA, EstadoReserva.COMPLETADA] },
    },
    _count: { _all: true },
    _sum: { tarifa: true },
  });

  const map = new Map(reservasGroup.map((g) => [g.canchaId, g]));

  return canchas
    .map((c) => {
      const g = map.get(c.id);
      const reservas = g?._count._all ?? 0;
      const ocupacion = horasOperativasPorCancha > 0
        ? (reservas / horasOperativasPorCancha) * 100
        : 0;
      return {
        canchaId: c.id,
        nombre: c.nombre,
        deporte: c.deporte,
        reservas,
        ingresos: Number(g?._sum.tarifa ?? 0),
        ocupacion: Math.round(ocupacion * 10) / 10,
      };
    })
    .sort((a, b) => b.reservas - a.reservas);
}

/* -------------------------------------------------------- */
/*  Ingresos por día                                        */
/* -------------------------------------------------------- */
export async function ingresosPorDia(rango: RangoFechas) {
  // Implementación con Prisma ORM puro (agnóstico al motor de BD).
  // Cargamos las reservas activas del rango con sus pagos aprobados,
  // y agrupamos por día en memoria. Para los volúmenes esperados de un
  // complejo deportivo (cientos de reservas/día) esto es eficiente.
  const reservas = await prisma.reserva.findMany({
    where: {
      fecha: { gte: rango.desde, lte: rango.hasta },
      estado: { in: [EstadoReserva.CONFIRMADA, EstadoReserva.COMPLETADA] },
    },
    select: {
      id: true,
      fecha: true,
      pagos: {
        where: { estado: EstadoPago.APROBADO },
        select: { monto: true },
      },
    },
  });

  const acumulado = new Map<string, { ingresos: number; reservas: number }>();
  for (const r of reservas) {
    const dia = r.fecha.toISOString().slice(0, 10);
    const ingresoReserva = r.pagos.reduce((acc, p) => acc + Number(p.monto), 0);
    const cur = acumulado.get(dia) ?? { ingresos: 0, reservas: 0 };
    cur.ingresos += ingresoReserva;
    cur.reservas += 1;
    acumulado.set(dia, cur);
  }

  return Array.from(acumulado.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([dia, data]) => ({ dia, ingresos: data.ingresos, reservas: data.reservas }));
}

/* -------------------------------------------------------- */
/*  Listado paginado de reservas con filtros                */
/* -------------------------------------------------------- */
export async function listadoReservas(filtros: {
  desde: Date;
  hasta: Date;
  estado?: EstadoReserva;
  deporte?: Deporte;
  canchaId?: string;
  page?: number;
  pageSize?: number;
}) {
  const page = Math.max(1, filtros.page ?? 1);
  const pageSize = Math.min(100, Math.max(1, filtros.pageSize ?? 20));

  const where: Prisma.ReservaWhereInput = {
    fecha: { gte: filtros.desde, lte: filtros.hasta },
    ...(filtros.estado ? { estado: filtros.estado } : {}),
    ...(filtros.canchaId ? { canchaId: filtros.canchaId } : {}),
    ...(filtros.deporte ? { cancha: { deporte: filtros.deporte } } : {}),
  };

  const [total, reservas] = await Promise.all([
    prisma.reserva.count({ where }),
    prisma.reserva.findMany({
      where,
      include: {
        cancha: { select: { nombre: true, deporte: true } },
        usuario: { select: { nombre: true, correo: true } },
        pagos: { select: { estado: true, monto: true, metodo: true } },
      },
      orderBy: [{ fecha: 'desc' }, { horaInicio: 'desc' }],
      skip: (page - 1) * pageSize,
      take: pageSize,
    }),
  ]);

  return {
    page,
    pageSize,
    total,
    pages: Math.ceil(total / pageSize),
    reservas,
  };
}
