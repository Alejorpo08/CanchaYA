import type { Request, Response } from 'express';
import { z } from 'zod';
import { asyncHandler } from '../../utils/asyncHandler';
import * as disponibilidad from './disponibilidad.service';

const querySchema = z.object({
  deporte: z.enum(['FUTBOL', 'BALONCESTO', 'TENIS', 'VOLEIBOL']).optional(),
  fecha: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, 'Formato de fecha inválido (YYYY-MM-DD)'),
  horaInicio: z.coerce.number().int().min(0).max(23).optional(),
});

export const consultar = asyncHandler(async (req: Request, res: Response) => {
  const params = querySchema.parse(req.query);
  // Construye fecha UTC al inicio del día solicitado
  const [yyyy, mm, dd] = params.fecha.split('-').map(Number);
  const fechaUTC = new Date(Date.UTC(yyyy, mm - 1, dd));
  const data = await disponibilidad.consultarDisponibilidad({
    deporte: params.deporte,
    fecha: fechaUTC,
    horaInicio: params.horaInicio,
  });
  res.json({
    fecha: params.fecha,
    deporte: params.deporte ?? null,
    canchas: data,
  });
});
