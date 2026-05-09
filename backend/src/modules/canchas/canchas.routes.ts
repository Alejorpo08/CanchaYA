/**
 * Rutas del módulo de canchas — UC-06 (FRQ-08, FRQ-09).
 *
 *  GET    /canchas                 → listado público (autenticados)
 *  GET    /canchas/:id             → detalle
 *  POST   /canchas                 → crear (admin)
 *  PATCH  /canchas/:id             → modificar (admin)
 *  POST   /canchas/:id/deshabilitar  → deshabilitar (admin)
 *  POST   /canchas/:id/habilitar     → habilitar (admin)
 *  PUT    /canchas/:id/tarifa      → ajustar tarifa de una franja (admin)
 */
import { Router } from 'express';
import { Rol } from '@prisma/client';
import { requireAuth, requireRole } from '../../middleware/auth';
import * as ctrl from './canchas.controller';

const router = Router();

router.use(requireAuth);

router.get('/', ctrl.list);
router.get('/:id', ctrl.get);

// Acciones de administración
router.post('/', requireRole(Rol.ADMINISTRADOR), ctrl.create);
router.patch('/:id', requireRole(Rol.ADMINISTRADOR), ctrl.update);
router.post('/:id/deshabilitar', requireRole(Rol.ADMINISTRADOR), ctrl.deshabilitar);
router.post('/:id/habilitar', requireRole(Rol.ADMINISTRADOR), ctrl.habilitar);
router.put('/:id/tarifa', requireRole(Rol.ADMINISTRADOR), ctrl.actualizarTarifa);

export default router;
