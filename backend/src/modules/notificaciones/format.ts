/**
 * Helpers de formato compartidos por las plantillas de correo.
 * Mantienen un único lugar de verdad para fechas/monedas en español.
 */

const formatterCOP = new Intl.NumberFormat('es-CO', {
  style: 'currency',
  currency: 'COP',
  maximumFractionDigits: 0,
});

export function formatCOP(monto: number): string {
  return formatterCOP.format(monto);
}

export function formatRangoHoras(inicio: number, fin: number): string {
  const f = (h: number) => `${String(h).padStart(2, '0')}:00`;
  return `${f(inicio)} – ${f(fin)}`;
}

export function formatFechaEs(fecha: Date): string {
  // Las fechas de reserva se almacenan a medianoche UTC de la fecha de calendario
  const d = new Date(fecha);
  return d.toLocaleDateString('es-CO', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  });
}

const deporteLabels: Record<string, string> = {
  FUTBOL: 'Fútbol',
  BALONCESTO: 'Baloncesto',
  TENIS: 'Tenis',
  VOLEIBOL: 'Voleibol',
};

export function formatDeporteEs(d: string): string {
  return deporteLabels[d] ?? d;
}
