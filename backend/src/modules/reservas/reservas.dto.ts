import { z } from 'zod';

export const crearReservaSchema = z.object({
  canchaId: z.string().min(1),
  fecha: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Formato de fecha inválido (YYYY-MM-DD)'),
  horaInicio: z.number().int().min(0).max(23),
  metodoPago: z.enum(['TARJETA_CREDITO', 'TARJETA_DEBITO', 'PSE']),
});

export const listMisReservasSchema = z.object({
  estado: z
    .enum(['CONFIRMADA', 'CANCELADA', 'COMPLETADA', 'PENDIENTE_PAGO'])
    .optional(),
});

export type CrearReservaInput = z.infer<typeof crearReservaSchema>;
