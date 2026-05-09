/**
 * Controladores HTTP para autenticación.
 * Mantienen los endpoints delgados: solo parsean entrada, llaman al servicio
 * y formatean la respuesta.
 */
import type { Request, Response } from 'express';
import { asyncHandler } from '../../utils/asyncHandler';
import { HttpError } from '../../utils/httpError';
import { registerSchema, loginSchema } from './auth.dto';
import * as authService from './auth.service';

export const register = asyncHandler(async (req: Request, res: Response) => {
  const data = registerSchema.parse(req.body);
  const result = await authService.register(data);
  res.status(201).json(result);
});

export const login = asyncHandler(async (req: Request, res: Response) => {
  const data = loginSchema.parse(req.body);
  const result = await authService.login(data);
  res.status(200).json(result);
});

export const me = asyncHandler(async (req: Request, res: Response) => {
  if (!req.user) throw HttpError.unauthorized();
  const profile = await authService.getProfile(req.user.sub);
  res.json(profile);
});
