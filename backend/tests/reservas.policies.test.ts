/**
 * Pruebas unitarias de las políticas de reservas (BR-01..06).
 *
 * Ejecutar con:  npm test
 */
import { describe, it, expect } from 'vitest';
import {
  aplicaReembolso,
  calcularHoraFin,
  cumpleAnticipacion,
  dentroHorarioOperacion,
  fechaHoraColombia,
  permiteNuevaReserva,
  validarPassword,
  type PolicyConfig,
} from '../src/modules/reservas/reservas.policies';

const CFG: PolicyConfig = {
  minLeadHours: 2,
  cancelFreeHours: 12,
  maxActiveReservations: 3,
  operatingHourStart: 6,
  operatingHourEnd: 22,
  slotDurationMin: 60,
};

/* ------------------------------------------------------------ */
describe('BR-05 — Horario de operación (6:00–22:00)', () => {
  it('acepta horas dentro del rango operativo', () => {
    expect(dentroHorarioOperacion(6, CFG)).toBe(true);
    expect(dentroHorarioOperacion(15, CFG)).toBe(true);
    expect(dentroHorarioOperacion(21, CFG)).toBe(true);
  });

  it('rechaza horas fuera del rango operativo', () => {
    expect(dentroHorarioOperacion(5, CFG)).toBe(false);
    expect(dentroHorarioOperacion(22, CFG)).toBe(false); // 22 ya está fuera
    expect(dentroHorarioOperacion(23, CFG)).toBe(false);
  });
});

/* ------------------------------------------------------------ */
describe('BR-01 — Anticipación mínima (≥2h)', () => {
  it('rechaza reserva con menos de 2 horas', () => {
    const ahora = new Date('2026-05-08T10:00:00-05:00');
    // Reserva el mismo día a las 11:00 → solo 1h de anticipación
    expect(cumpleAnticipacion('2026-05-08', 11, CFG, ahora)).toBe(false);
  });

  it('acepta reserva exacta a 2h de anticipación', () => {
    const ahora = new Date('2026-05-08T10:00:00-05:00');
    expect(cumpleAnticipacion('2026-05-08', 12, CFG, ahora)).toBe(true);
  });

  it('acepta reservas de días futuros', () => {
    const ahora = new Date('2026-05-08T20:00:00-05:00');
    expect(cumpleAnticipacion('2026-05-10', 8, CFG, ahora)).toBe(true);
  });

  it('rechaza reserva en el pasado', () => {
    const ahora = new Date('2026-05-08T10:00:00-05:00');
    expect(cumpleAnticipacion('2026-05-08', 9, CFG, ahora)).toBe(false);
    expect(cumpleAnticipacion('2026-05-07', 18, CFG, ahora)).toBe(false);
  });
});

/* ------------------------------------------------------------ */
describe('BR-03 — Máximo 3 reservas activas', () => {
  it('permite cuando hay menos de 3 activas', () => {
    expect(permiteNuevaReserva(0, CFG)).toBe(true);
    expect(permiteNuevaReserva(2, CFG)).toBe(true);
  });
  it('rechaza cuando ya hay 3 o más activas', () => {
    expect(permiteNuevaReserva(3, CFG)).toBe(false);
    expect(permiteNuevaReserva(5, CFG)).toBe(false);
  });
});

/* ------------------------------------------------------------ */
describe('BR-02 — Política de cancelación (reembolso ≥12h)', () => {
  it('aplica reembolso con más de 12h de anticipación', () => {
    const ahora = new Date('2026-05-08T10:00:00-05:00');
    expect(aplicaReembolso('2026-05-09', 8, CFG, ahora)).toBe(true);   // 22h
    expect(aplicaReembolso('2026-05-08', 22, CFG, ahora)).toBe(true);  // 12h exactas
  });

  it('NO aplica reembolso con menos de 12h', () => {
    const ahora = new Date('2026-05-08T10:00:00-05:00');
    expect(aplicaReembolso('2026-05-08', 18, CFG, ahora)).toBe(false); // 8h
    expect(aplicaReembolso('2026-05-08', 11, CFG, ahora)).toBe(false); // 1h
  });
});

/* ------------------------------------------------------------ */
describe('BR-06 — Franja fija de 1 hora', () => {
  it('horaFin = horaInicio + 1', () => {
    expect(calcularHoraFin(8, CFG)).toBe(9);
    expect(calcularHoraFin(15, CFG)).toBe(16);
    expect(calcularHoraFin(21, CFG)).toBe(22);
  });
});

/* ------------------------------------------------------------ */
describe('UC-01 — Validación de contraseña', () => {
  it('acepta contraseña que cumple todos los criterios', () => {
    expect(validarPassword('Admin1234*').ok).toBe(true);
    expect(validarPassword('SuperSecreta9!').ok).toBe(true);
  });

  it('rechaza contraseñas demasiado cortas', () => {
    const r = validarPassword('Ab1!');
    expect(r.ok).toBe(false);
    expect(r.faltantes).toContain('mínimo 8 caracteres');
  });

  it('rechaza si falta mayúscula', () => {
    const r = validarPassword('admin1234*');
    expect(r.ok).toBe(false);
    expect(r.faltantes).toContain('una mayúscula');
  });

  it('rechaza si falta número', () => {
    const r = validarPassword('AdminAdmin*');
    expect(r.ok).toBe(false);
    expect(r.faltantes).toContain('un número');
  });

  it('rechaza si falta carácter especial', () => {
    const r = validarPassword('Admin12345');
    expect(r.ok).toBe(false);
    expect(r.faltantes).toContain('un carácter especial');
  });

  it('reporta múltiples faltantes a la vez', () => {
    const r = validarPassword('abc');
    expect(r.faltantes).toEqual(
      expect.arrayContaining([
        'mínimo 8 caracteres',
        'una mayúscula',
        'un número',
        'un carácter especial',
      ])
    );
  });
});

/* ------------------------------------------------------------ */
describe('Helper — fechaHoraColombia', () => {
  it('convierte hora local Colombia a UTC sumando 5h', () => {
    const d = fechaHoraColombia('2026-05-08', 9);
    // 09:00 Colombia = 14:00 UTC
    expect(d.toISOString()).toBe('2026-05-08T14:00:00.000Z');
  });
});
