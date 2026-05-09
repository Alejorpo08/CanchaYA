/**
 * Rutas de reportes (admin) — FRQ-10.
 *
 *  GET /reportes/resumen?desde&hasta
 *  GET /reportes/ocupacion?desde&hasta
 *  GET /reportes/ingresos?desde&hasta
 *  GET /reportes/reservas?desde&hasta&estado&deporte&canchaId&page&pageSize
 */
import { Router } from 'express';
import { Rol } from '@prisma/client';
import { requireAuth, requireRole } from '../../middleware/auth';
import * as ctrl from './reportes.controller';

const router = Router();

router.use(requireAuth, requireRole(Rol.ADMINISTRADOR));

router.get('/resumen', ctrl.resumen);
router.get('/ocupacion', ctrl.ocupacion);
router.get('/ingresos', ctrl.ingresos);
router.get('/reservas', ctrl.listado);

export default router;
