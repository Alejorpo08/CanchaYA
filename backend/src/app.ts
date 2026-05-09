/**
 * Configuración de la aplicación Express.
 *  - Helmet (NFR-03)
 *  - CORS configurado para el frontend
 *  - Rate-limit global moderado
 *  - Logging en desarrollo
 *  - Manejo de errores centralizado
 */
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import rateLimit from 'express-rate-limit';

import { env } from './config/env';
import { errorHandler } from './middleware/errorHandler';
import authRoutes from './modules/auth/auth.routes';
import canchasRoutes from './modules/canchas/canchas.routes';
import {
  reservasRouter,
  disponibilidadRouter,
} from './modules/reservas/reservas.routes';
import reportesRoutes from './modules/reportes/reportes.routes';
import pagosRoutes from './modules/pagos/pagos.routes';

const app = express();

app.use(helmet());
app.use(
  cors({
    origin: env.CORS_ORIGIN.split(',').map((s) => s.trim()),
    credentials: true,
  })
);
app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true }));

if (env.NODE_ENV === 'development') {
  app.use(morgan('dev'));
}

app.use(
  rateLimit({
    windowMs: 60 * 1000,
    max: 200,
    standardHeaders: true,
    legacyHeaders: false,
  })
);

// Health check
app.get('/health', (_req, res) => {
  res.json({
    status: 'ok',
    service: 'canchaya-backend',
    timestamp: new Date().toISOString(),
  });
});

// Rutas API
app.use(`${env.API_PREFIX}/auth`, authRoutes);
app.use(`${env.API_PREFIX}/canchas`, canchasRoutes);
app.use(`${env.API_PREFIX}/disponibilidad`, disponibilidadRouter);
app.use(`${env.API_PREFIX}/reservas`, reservasRouter);
app.use(`${env.API_PREFIX}/reportes`, reportesRoutes);
app.use(`${env.API_PREFIX}/pagos`, pagosRoutes);

// 404
app.use((_req, res) => {
  res.status(404).json({
    error: 'NOT_FOUND',
    message: 'Endpoint no encontrado',
  });
});

// Error handler (siempre al final)
app.use(errorHandler);

export default app;
