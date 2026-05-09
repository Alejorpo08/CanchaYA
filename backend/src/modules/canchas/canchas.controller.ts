import type { Request, Response } from 'express';
import { z } from 'zod';
import { asyncHandler } from '../../utils/asyncHandler';
import {
  createCanchaSchema,
  updateCanchaSchema,
  listCanchasSchema,
} from './canchas.dto';
import * as canchasService from './canchas.service';

export const list = asyncHandler(async (req: Request, res: Response) => {
  const filtros = listCanchasSchema.parse(req.query);
  const canchas = await canchasService.listCanchas(filtros);
  res.json(canchas);
});

export const get = asyncHandler(async (req: Request, res: Response) => {
  const cancha = await canchasService.getCancha(req.params.id);
  res.json(cancha);
});

export const create = asyncHandler(async (req: Request, res: Response) => {
  const data = createCanchaSchema.parse(req.body);
  const cancha = await canchasService.createCancha(data);
  res.status(201).json(cancha);
});

export const update = asyncHandler(async (req: Request, res: Response) => {
  const data = updateCanchaSchema.parse(req.body);
  const cancha = await canchasService.updateCancha(req.params.id, data);
  res.json(cancha);
});

export const deshabilitar = asyncHandler(async (req: Request, res: Response) => {
  const cancha = await canchasService.deshabilitarCancha(req.params.id);
  res.json(cancha);
});

export const habilitar = asyncHandler(async (req: Request, res: Response) => {
  const cancha = await canchasService.habilitarCancha(req.params.id);
  res.json(cancha);
});

const tarifaSchema = z.object({
  diaSemana: z.number().int().min(0).max(6),
  horaInicio: z.number().int().min(0).max(23),
  tarifa: z.number().positive(),
});

export const actualizarTarifa = asyncHandler(async (req: Request, res: Response) => {
  const data = tarifaSchema.parse(req.body);
  const horario = await canchasService.actualizarTarifaFranja({
    canchaId: req.params.id,
    ...data,
  });
  res.json(horario);
});
