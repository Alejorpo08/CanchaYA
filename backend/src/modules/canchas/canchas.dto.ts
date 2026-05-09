/**
 * DTOs y validadores Zod para gestión de canchas (UC-06).
 */
import { z } from 'zod';

const deporteEnum = z.enum(['FUTBOL', 'BALONCESTO', 'TENIS', 'VOLEIBOL']);

export const createCanchaSchema = z.object({
  nombre: z.string().trim().min(2).max(80),
  deporte: deporteEnum,
  capacidad: z.number().int().positive().max(100),
  tarifaHora: z.number().positive(),
  descripcion: z.string().trim().max(500).optional(),
  fotoUrl: z.string().url().optional(),
});

export const updateCanchaSchema = createCanchaSchema.partial().extend({
  estado: z.enum(['HABILITADA', 'DESHABILITADA']).optional(),
});

export const listCanchasSchema = z.object({
  deporte: deporteEnum.optional(),
  estado: z.enum(['HABILITADA', 'DESHABILITADA']).optional(),
});

export type CreateCanchaInput = z.infer<typeof createCanchaSchema>;
export type UpdateCanchaInput = z.infer<typeof updateCanchaSchema>;
