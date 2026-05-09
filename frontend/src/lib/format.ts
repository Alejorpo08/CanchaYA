/**
 * Utilidades de formato para CanchaYa.
 */
import type { Deporte, EstadoReserva } from '../types';

const formatterCOP = new Intl.NumberFormat('es-CO', {
  style: 'currency',
  currency: 'COP',
  maximumFractionDigits: 0,
});

export function formatCOP(monto: number | string): string {
  return formatterCOP.format(typeof monto === 'string' ? Number(monto) : monto);
}

export function formatHora(h: number): string {
  return `${String(h).padStart(2, '0')}:00`;
}

export function formatRango(horaInicio: number, horaFin: number): string {
  return `${formatHora(horaInicio)} – ${formatHora(horaFin)}`;
}

const deporteLabels: Record<Deporte, string> = {
  FUTBOL: 'Fútbol',
  BALONCESTO: 'Baloncesto',
  TENIS: 'Tenis',
  VOLEIBOL: 'Voleibol',
};

export function formatDeporte(d: Deporte): string {
  return deporteLabels[d];
}

const estadoReservaLabels: Record<EstadoReserva, { label: string; color: string }> = {
  CONFIRMADA: { label: 'Confirmada', color: 'bg-emerald-50 text-emerald-700 ring-emerald-200' },
  PENDIENTE_PAGO: { label: 'Pendiente de pago', color: 'bg-amber-50 text-amber-700 ring-amber-200' },
  CANCELADA: { label: 'Cancelada', color: 'bg-slate-50 text-slate-600 ring-slate-200' },
  COMPLETADA: { label: 'Completada', color: 'bg-sky-50 text-sky-700 ring-sky-200' },
};

export function badgeReserva(estado: EstadoReserva) {
  return estadoReservaLabels[estado];
}

export function formatFechaISO(iso: string): string {
  // Recibe "YYYY-MM-DD" o "YYYY-MM-DDTHH..."; devuelve "8 may 2026"
  const yyyymmdd = iso.slice(0, 10);
  const [y, m, d] = yyyymmdd.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d)).toLocaleDateString('es-CO', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  });
}

export function hoyISO(): string {
  const ahora = new Date();
  const y = ahora.getFullYear();
  const m = String(ahora.getMonth() + 1).padStart(2, '0');
  const d = String(ahora.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}
