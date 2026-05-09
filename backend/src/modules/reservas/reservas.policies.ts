/**
 * Reglas de negocio puras (sin acceso a BD) para reservas.
 *
 * Vivien aquí para poder probarse en aislamiento con Vitest sin
 * necesidad de levantar Postgres ni mocks complejos.
 *
 * Implementa: BR-01, BR-02, BR-03, BR-05, BR-06.
 */

export interface PolicyConfig {
  minLeadHours: number;       // BR-01
  cancelFreeHours: number;    // BR-02
  maxActiveReservations: number; // BR-03
  operatingHourStart: number; // BR-05
  operatingHourEnd: number;   // BR-05
  slotDurationMin: number;    // BR-06
}

/**
 * Convierte fecha YYYY-MM-DD + hora local Colombia (UTC-5) a Date UTC.
 */
export function fechaHoraColombia(fechaISO: string, hora: number): Date {
  const [yyyy, mm, dd] = fechaISO.split('-').map(Number);
  return new Date(Date.UTC(yyyy, mm - 1, dd, hora + 5, 0, 0));
}

/* -------- BR-05 : horario de operación -------- */
export function dentroHorarioOperacion(hora: number, cfg: PolicyConfig): boolean {
  return hora >= cfg.operatingHourStart && hora < cfg.operatingHourEnd;
}

/* -------- BR-01 : anticipación mínima -------- */
export function cumpleAnticipacion(
  fechaISO: string,
  hora: number,
  cfg: PolicyConfig,
  ahora: Date = new Date()
): boolean {
  const inicio = fechaHoraColombia(fechaISO, hora);
  const horasHasta = (inicio.getTime() - ahora.getTime()) / 3_600_000;
  return horasHasta >= cfg.minLeadHours;
}

/* -------- BR-03 : máximo de reservas activas -------- */
export function permiteNuevaReserva(activasActuales: number, cfg: PolicyConfig): boolean {
  return activasActuales < cfg.maxActiveReservations;
}

/* -------- BR-02 : política de reembolso -------- */
export function aplicaReembolso(
  fechaISO: string,
  hora: number,
  cfg: PolicyConfig,
  ahora: Date = new Date()
): boolean {
  const inicio = fechaHoraColombia(fechaISO, hora);
  const horasHasta = (inicio.getTime() - ahora.getTime()) / 3_600_000;
  return horasHasta >= cfg.cancelFreeHours;
}

/* -------- BR-06 : franja fija (utility) -------- */
export function calcularHoraFin(horaInicio: number, cfg: PolicyConfig): number {
  return horaInicio + cfg.slotDurationMin / 60;
}

/* -------- Validador de contraseña (UC-01) -------- */
export function validarPassword(p: string): {
  ok: boolean;
  faltantes: string[];
} {
  const checks = {
    long: p.length >= 8,
    upper: /[A-Z]/.test(p),
    number: /\d/.test(p),
    special: /[!@#$%^&*()_\-+=[\]{};':"\\|,.<>/?]/.test(p),
  };
  const faltantes: string[] = [];
  if (!checks.long) faltantes.push('mínimo 8 caracteres');
  if (!checks.upper) faltantes.push('una mayúscula');
  if (!checks.number) faltantes.push('un número');
  if (!checks.special) faltantes.push('un carácter especial');
  return { ok: faltantes.length === 0, faltantes };
}
