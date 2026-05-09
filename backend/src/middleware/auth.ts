/**
 * Middlewares de autenticación y autorización.
 *  - requireAuth: valida JWT y carga el usuario en req.user
 *  - requireRole: restringe acceso por rol
 *
 * Cubre NFR-03 y se reutiliza en todos los CU protegidos.
 */
import type { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { Rol } from '@prisma/client';
import { env } from '../config/env';
import { HttpError } from '../utils/httpError';

export interface JwtPayload {
  sub: string;          // userId
  rol: Rol;
  correo: string;
}

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Express {
    interface Request {
      user?: JwtPayload;
    }
  }
}

export function requireAuth(req: Request, _res: Response, next: NextFunction) {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) {
    return next(HttpError.unauthorized('Token de autenticación requerido'));
  }
  const token = header.slice(7).trim();
  try {
    const payload = jwt.verify(token, env.JWT_SECRET) as JwtPayload;
    req.user = payload;
    next();
  } catch {
    next(HttpError.unauthorized('Token inválido o expirado'));
  }
}

export function requireRole(...roles: Rol[]) {
  return (req: Request, _res: Response, next: NextFunction) => {
    if (!req.user) return next(HttpError.unauthorized());
    if (!roles.includes(req.user.rol)) {
      return next(HttpError.forbidden('Permisos insuficientes para esta acción'));
    }
    next();
  };
}
