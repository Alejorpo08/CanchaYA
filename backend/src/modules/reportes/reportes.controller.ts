import type { Request, Response } from 'express';
import { z } from 'zod';
import { asyncHandler } from '../../utils/asyncHandler';
import * as reportesService from './reportes.service';

const fechaSchema = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);

const rangoSchema = z.object({
  desde: fechaSchema,
  hasta: fechaSchema,
});

function parseRango(q: unknown) {
  const { desde, hasta } = rangoSchema.parse(q);
  return {
    desde: new Date(`${desde}T00:00:00.000Z`),
    hasta: new Date(`${hasta}T00:00:00.000Z`),
  };
}

export const resumen = asyncHandler(async (req: Request, res: Response) => {
  const rango = parseRango(req.query);
  res.json(await reportesService.resumenGeneral(rango));
});

export const ocupacion = asyncHandler(async (req: Request, res: Response) => {
  const rango = parseRango(req.query);
  res.json(await reportesService.ocupacionPorCancha(rango));
});

export const ingresos = asyncHandler(async (req: Request, res: Response) => {
  const rango = parseRango(req.query);
  res.json(await reportesService.ingresosPorDia(rango));
});

const listadoSchema = rangoSchema.extend({
  estado: z
    .enum(['CONFIRMADA', 'CANCELADA', 'COMPLETADA', 'PENDIENTE_PAGO'])
    .optional(),
  deporte: z.enum(['FUTBOL', 'BALONCESTO', 'TENIS', 'VOLEIBOL']).optional(),
  canchaId: z.string().optional(),
  page: z.coerce.number().int().min(1).optional(),
  pageSize: z.coerce.number().int().min(1).max(100).optional(),
});

export const listado = asyncHandler(async (req: Request, res: Response) => {
  const params = listadoSchema.parse(req.query);
  res.json(
    await reportesService.listadoReservas({
      desde: new Date(`${params.desde}T00:00:00.000Z`),
      hasta: new Date(`${params.hasta}T00:00:00.000Z`),
      estado: params.estado,
      deporte: params.deporte,
      canchaId: params.canchaId,
      page: params.page,
      pageSize: params.pageSize,
    })
  );
});
