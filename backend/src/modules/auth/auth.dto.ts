/**
 * Esquemas de validación Zod para el módulo de autenticación.
 *
 * Cumple los criterios de contraseña del UC-01:
 *   mín. 8 caracteres, 1 mayúscula, 1 número, 1 especial.
 */
import { z } from 'zod';

// Regex: ≥1 mayúscula, ≥1 número, ≥1 carácter especial
const passwordRegex =
  /^(?=.*[A-Z])(?=.*\d)(?=.*[!@#$%^&*()_\-+=[\]{};':"\\|,.<>/?]).{8,}$/;

export const registerSchema = z.object({
  nombre: z
    .string()
    .trim()
    .min(2, 'Nombre demasiado corto')
    .max(80, 'Nombre demasiado largo'),
  correo: z.string().trim().toLowerCase().email('Correo electrónico inválido'),
  telefono: z
    .string()
    .trim()
    .regex(/^[+\d\s\-()]{7,20}$/, 'Teléfono inválido'),
  password: z
    .string()
    .regex(
      passwordRegex,
      'Contraseña: mínimo 8 caracteres, 1 mayúscula, 1 número y 1 carácter especial'
    ),
});

export const loginSchema = z.object({
  correo: z.string().trim().toLowerCase().email('Correo electrónico inválido'),
  password: z.string().min(1, 'Contraseña requerida'),
});

export type RegisterInput = z.infer<typeof registerSchema>;
export type LoginInput = z.infer<typeof loginSchema>;
