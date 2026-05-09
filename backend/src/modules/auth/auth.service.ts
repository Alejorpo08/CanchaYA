/**
 * Lógica de negocio para autenticación.
 *
 * Implementa:
 *   UC-01 — Registrar usuario (FRQ-01)
 *   UC-02 — Autenticar usuario (FRQ-02) con bloqueo tras 5 intentos (FE1)
 *   NFR-03 — Hashing bcrypt
 */
import bcrypt from 'bcrypt';
import jwt, { SignOptions } from 'jsonwebtoken';
import { Rol, Usuario } from '@prisma/client';
import { prisma } from '../../config/prisma';
import { env } from '../../config/env';
import { HttpError } from '../../utils/httpError';
import { RegisterInput, LoginInput } from './auth.dto';

export interface AuthResult {
  token: string;
  usuario: {
    id: string;
    nombre: string;
    correo: string;
    rol: Rol;
  };
}

function buildToken(user: Usuario): string {
  const options: SignOptions = { expiresIn: env.JWT_EXPIRES_IN as SignOptions['expiresIn'] };
  return jwt.sign(
    { sub: user.id, rol: user.rol, correo: user.correo },
    env.JWT_SECRET,
    options
  );
}

function publicUser(user: Usuario) {
  return {
    id: user.id,
    nombre: user.nombre,
    correo: user.correo,
    rol: user.rol,
  };
}

/* --------------------------------------------------------------
 *  UC-01 — Registrar usuario
 * -------------------------------------------------------------- */
export async function register(input: RegisterInput): Promise<AuthResult> {
  // Paso 4 del flujo principal: validar correo no registrado
  const exists = await prisma.usuario.findUnique({
    where: { correo: input.correo },
  });
  if (exists) {
    throw HttpError.conflict('Este correo ya está registrado');
  }

  const passwordHash = await bcrypt.hash(input.password, env.BCRYPT_ROUNDS);

  // Paso 6: almacena usuario
  const usuario = await prisma.usuario.create({
    data: {
      nombre: input.nombre,
      correo: input.correo,
      telefono: input.telefono,
      passwordHash,
    },
  });

  // Paso 6 (cont.): correo de confirmación → registra notificación pendiente.
  // El envío real se delegará a un worker de notificaciones (FRQ-07).
  await prisma.notificacion.create({
    data: {
      usuarioId: usuario.id,
      tipo: 'CORREO_CONFIRMACION_REGISTRO',
      asunto: 'Bienvenido a CanchaYa',
      mensaje: `Hola ${usuario.nombre}, tu cuenta fue creada con éxito.`,
    },
  });

  return {
    token: buildToken(usuario),
    usuario: publicUser(usuario),
  };
}

/* --------------------------------------------------------------
 *  UC-02 — Autenticar usuario  (FE1: bloqueo tras 5 intentos)
 * -------------------------------------------------------------- */
export async function login(input: LoginInput): Promise<AuthResult> {
  const usuario = await prisma.usuario.findUnique({
    where: { correo: input.correo },
  });

  // Mensaje genérico (no filtrar si existe o no la cuenta)
  if (!usuario || !usuario.activo) {
    throw HttpError.unauthorized('Correo o contraseña incorrectos');
  }

  // FE1 — cuenta actualmente bloqueada
  if (usuario.bloqueadoHasta && usuario.bloqueadoHasta > new Date()) {
    const minutos = Math.ceil(
      (usuario.bloqueadoHasta.getTime() - Date.now()) / 60_000
    );
    throw HttpError.locked(
      `Cuenta bloqueada por seguridad. Intenta de nuevo en ${minutos} minutos.`
    );
  }

  const ok = await bcrypt.compare(input.password, usuario.passwordHash);

  if (!ok) {
    const intentos = usuario.intentosFallidos + 1;
    const debeBloquearse = intentos >= env.MAX_LOGIN_ATTEMPTS;

    await prisma.usuario.update({
      where: { id: usuario.id },
      data: {
        intentosFallidos: debeBloquearse ? 0 : intentos,
        bloqueadoHasta: debeBloquearse
          ? new Date(Date.now() + env.LOCKOUT_MINUTES * 60_000)
          : usuario.bloqueadoHasta,
      },
    });

    if (debeBloquearse) {
      // Notificación de alerta (envío real → worker)
      await prisma.notificacion.create({
        data: {
          usuarioId: usuario.id,
          tipo: 'ALERTA_BLOQUEO',
          asunto: 'Alerta de seguridad - cuenta bloqueada',
          mensaje: `Tu cuenta fue bloqueada por ${env.LOCKOUT_MINUTES} minutos tras múltiples intentos fallidos de inicio de sesión.`,
        },
      });
      throw HttpError.locked(
        `Cuenta bloqueada por ${env.LOCKOUT_MINUTES} minutos por motivos de seguridad.`
      );
    }

    throw HttpError.unauthorized('Correo o contraseña incorrectos');
  }

  // Login exitoso → reinicia contadores
  await prisma.usuario.update({
    where: { id: usuario.id },
    data: { intentosFallidos: 0, bloqueadoHasta: null },
  });

  return {
    token: buildToken(usuario),
    usuario: publicUser(usuario),
  };
}

/* --------------------------------------------------------------
 *  Perfil — devuelve datos del usuario autenticado
 * -------------------------------------------------------------- */
export async function getProfile(userId: string) {
  const usuario = await prisma.usuario.findUnique({
    where: { id: userId },
    select: {
      id: true,
      nombre: true,
      correo: true,
      telefono: true,
      rol: true,
      createdAt: true,
    },
  });
  if (!usuario) throw HttpError.notFound('Usuario no encontrado');
  return usuario;
}
