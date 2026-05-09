/**
 * Rutas del módulo de autenticación.
 *
 *  POST /auth/register   → UC-01 / FRQ-01
 *  POST /auth/login      → UC-02 / FRQ-02
 *  GET  /auth/me         → datos del usuario autenticado
 */
import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { requireAuth } from '../../middleware/auth';
import * as ctrl from './auth.controller';

const router = Router();

// Rate limit defensivo en endpoints sensibles
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 50,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    error: 'TOO_MANY_REQUESTS',
    message: 'Demasiadas solicitudes. Intenta de nuevo más tarde.',
  },
});

router.post('/register', authLimiter, ctrl.register);
router.post('/login', authLimiter, ctrl.login);
router.get('/me', requireAuth, ctrl.me);

export default router;
