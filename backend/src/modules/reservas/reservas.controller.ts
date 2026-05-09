import type { Request, Response } from 'express';
import { asyncHandler } from '../../utils/asyncHandler';
import { HttpError } from '../../utils/httpError';
import { crearReservaSchema, listMisReservasSchema } from './reservas.dto';
import * as reservasService from './reservas.service';

export const crear = asyncHandler(async (req: Request, res: Response) => {
  if (!req.user) throw HttpError.unauthorized();
  const data = crearReservaSchema.parse(req.body);
  const reserva = await reservasService.crearReserva(req.user.sub, data);
  res.status(201).json(reserva);
});

export const cancelar = asyncHandler(async (req: Request, res: Response) => {
  if (!req.user) throw HttpError.unauthorized();
  const result = await reservasService.cancelarReserva(req.user.sub, req.params.id);
  res.json(result);
});

export const misReservas = asyncHandler(async (req: Request, res: Response) => {
  if (!req.user) throw HttpError.unauthorized();
  const filtros = listMisReservasSchema.parse(req.query);
  const reservas = await reservasService.listarMisReservas(req.user.sub, filtros);
  res.json(reservas);
});

export const obtener = asyncHandler(async (req: Request, res: Response) => {
  if (!req.user) throw HttpError.unauthorized();
  const reserva = await reservasService.getReserva(req.user.sub, req.params.id);
  res.json(reserva);
});
