/**
 * Rutas de reservas y disponibilidad.
 *
 *  GET    /disponibilidad        → UC-03 (FRQ-03)
 *  POST   /reservas              → UC-04 (FRQ-04)
 *  POST   /reservas/:id/cancelar → UC-05 (FRQ-06)
 *  GET    /reservas/mis          → "Mis reservas"
 *  GET    /reservas/:id          → detalle
 */
import { Router } from 'express';
import { requireAuth } from '../../middleware/auth';
import * as reservasCtrl from './reservas.controller';
import * as disponibilidadCtrl from './disponibilidad.controller';

export const disponibilidadRouter = Router();
disponibilidadRouter.use(requireAuth);
disponibilidadRouter.get('/', disponibilidadCtrl.consultar);

export const reservasRouter = Router();
reservasRouter.use(requireAuth);
reservasRouter.get('/mis', reservasCtrl.misReservas);
reservasRouter.get('/:id', reservasCtrl.obtener);
reservasRouter.post('/', reservasCtrl.crear);
reservasRouter.post('/:id/cancelar', reservasCtrl.cancelar);
