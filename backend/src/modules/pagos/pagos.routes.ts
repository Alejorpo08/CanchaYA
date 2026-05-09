/**
 * Rutas del módulo de pagos.
 *
 *  POST /pagos/webhook  → endpoint público (sin auth) para callbacks de la pasarela
 *  GET  /pagos/info     → diagnóstico (admin)
 */
import { Router } from 'express';
import { Rol } from '@prisma/client';
import { requireAuth, requireRole } from '../../middleware/auth';
import * as ctrl from './pagos.controller';

const router = Router();

router.post('/webhook', ctrl.webhook);
router.get('/info', requireAuth, requireRole(Rol.ADMINISTRADOR), ctrl.info);

export default router;
