/**
 * Plantillas HTML para los correos del sistema.
 * Diseño minimalista compatible con la mayoría de clientes de correo.
 */

interface BaseProps {
  nombre: string;
}

const BASE_STYLES = `
  font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Helvetica, Arial, sans-serif;
  color: #0f172a;
  line-height: 1.5;
`;

function wrap(content: string): string {
  return `<!doctype html>
<html lang="es">
<body style="margin:0;padding:24px;background:#f8fafc;${BASE_STYLES}">
  <table width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;margin:0 auto;background:#ffffff;border-radius:12px;border:1px solid #e2e8f0;">
    <tr><td style="padding:24px 28px;border-bottom:1px solid #e2e8f0;">
      <table width="100%"><tr>
        <td><strong style="color:#059669;font-size:18px;">CanchaYa</strong></td>
        <td align="right" style="font-size:11px;color:#64748b;">SportField S.A.S.</td>
      </tr></table>
    </td></tr>
    <tr><td style="padding:28px;">
      ${content}
    </td></tr>
    <tr><td style="padding:18px 28px;border-top:1px solid #e2e8f0;font-size:11px;color:#94a3b8;">
      © 2026 SportField S.A.S. · Calle 10 #43A-30, Medellín · Este correo fue generado automáticamente.
    </td></tr>
  </table>
</body></html>`;
}

export function bienvenida(p: BaseProps) {
  return wrap(`
    <h2 style="margin:0 0 12px;">¡Bienvenido, ${p.nombre}! 👋</h2>
    <p style="margin:0 0 16px;color:#475569;">
      Tu cuenta en <strong>CanchaYa</strong> fue creada con éxito.
      Ya puedes consultar disponibilidad y reservar canchas en línea.
    </p>
    <p style="margin:0;color:#475569;font-size:13px;">
      Recuerda: las reservas requieren al menos 2 horas de anticipación
      y la cancelación gratuita está disponible hasta 12 horas antes del inicio.
    </p>
  `);
}

export function alertaBloqueo(p: BaseProps & { minutos: number }) {
  return wrap(`
    <h2 style="margin:0 0 12px;color:#b91c1c;">Alerta de seguridad 🔒</h2>
    <p style="margin:0 0 12px;color:#475569;">
      Hola ${p.nombre},
    </p>
    <p style="margin:0 0 12px;color:#475569;">
      Detectamos varios intentos fallidos de inicio de sesión en tu cuenta.
      Por seguridad, hemos bloqueado el acceso por <strong>${p.minutos} minutos</strong>.
    </p>
    <p style="margin:0;color:#475569;font-size:13px;">
      Si no fuiste tú, te recomendamos cambiar tu contraseña al volver a ingresar.
    </p>
  `);
}

interface ReservaProps extends BaseProps {
  codigo: string;
  cancha: string;
  deporte: string;
  fecha: string;     // ya formateada
  horario: string;   // "07:00 – 08:00"
  tarifa: string;    // ya formateada
}

export function confirmacionReserva(p: ReservaProps) {
  return wrap(`
    <h2 style="margin:0 0 12px;">Reserva confirmada ✅</h2>
    <p style="margin:0 0 16px;color:#475569;">
      Hola ${p.nombre}, tu reserva fue procesada con éxito.
    </p>
    <table cellpadding="0" cellspacing="0" style="width:100%;border-collapse:collapse;font-size:14px;">
      <tr><td style="padding:8px 0;color:#64748b;">Código</td><td align="right" style="font-family:monospace;color:#0f172a;">${p.codigo}</td></tr>
      <tr><td style="padding:8px 0;color:#64748b;border-top:1px solid #f1f5f9;">Cancha</td><td align="right" style="border-top:1px solid #f1f5f9;">${p.cancha}</td></tr>
      <tr><td style="padding:8px 0;color:#64748b;border-top:1px solid #f1f5f9;">Deporte</td><td align="right" style="border-top:1px solid #f1f5f9;">${p.deporte}</td></tr>
      <tr><td style="padding:8px 0;color:#64748b;border-top:1px solid #f1f5f9;">Fecha</td><td align="right" style="border-top:1px solid #f1f5f9;">${p.fecha}</td></tr>
      <tr><td style="padding:8px 0;color:#64748b;border-top:1px solid #f1f5f9;">Horario</td><td align="right" style="border-top:1px solid #f1f5f9;">${p.horario}</td></tr>
      <tr><td style="padding:8px 0;color:#64748b;border-top:1px solid #f1f5f9;"><strong>Tarifa</strong></td><td align="right" style="border-top:1px solid #f1f5f9;color:#059669;font-weight:600;">${p.tarifa}</td></tr>
    </table>
    <p style="margin:20px 0 0;color:#475569;font-size:13px;">
      Te esperamos. Si necesitas cancelar, recuerda hacerlo con al menos 12 horas de anticipación.
    </p>
  `);
}

export function recordatorioReserva(p: ReservaProps) {
  return wrap(`
    <h2 style="margin:0 0 12px;">Recordatorio de reserva ⏰</h2>
    <p style="margin:0 0 16px;color:#475569;">
      Hola ${p.nombre}, tu reserva es <strong>mañana</strong>.
    </p>
    <table cellpadding="0" cellspacing="0" style="width:100%;border-collapse:collapse;font-size:14px;">
      <tr><td style="padding:8px 0;color:#64748b;">Código</td><td align="right" style="font-family:monospace;">${p.codigo}</td></tr>
      <tr><td style="padding:8px 0;color:#64748b;border-top:1px solid #f1f5f9;">Cancha</td><td align="right" style="border-top:1px solid #f1f5f9;">${p.cancha}</td></tr>
      <tr><td style="padding:8px 0;color:#64748b;border-top:1px solid #f1f5f9;">Fecha</td><td align="right" style="border-top:1px solid #f1f5f9;">${p.fecha}</td></tr>
      <tr><td style="padding:8px 0;color:#64748b;border-top:1px solid #f1f5f9;">Horario</td><td align="right" style="border-top:1px solid #f1f5f9;">${p.horario}</td></tr>
    </table>
    <p style="margin:20px 0 0;color:#475569;font-size:13px;">
      Llega 10 minutos antes y disfruta del partido.
    </p>
  `);
}

export function cancelacionReserva(
  p: ReservaProps & { aplicaReembolso: boolean }
) {
  return wrap(`
    <h2 style="margin:0 0 12px;">Reserva cancelada</h2>
    <p style="margin:0 0 12px;color:#475569;">
      Hola ${p.nombre}, tu reserva <strong>${p.codigo}</strong> fue cancelada.
    </p>
    <table cellpadding="0" cellspacing="0" style="width:100%;border-collapse:collapse;font-size:14px;">
      <tr><td style="padding:8px 0;color:#64748b;">Cancha</td><td align="right">${p.cancha}</td></tr>
      <tr><td style="padding:8px 0;color:#64748b;border-top:1px solid #f1f5f9;">Fecha</td><td align="right" style="border-top:1px solid #f1f5f9;">${p.fecha}</td></tr>
      <tr><td style="padding:8px 0;color:#64748b;border-top:1px solid #f1f5f9;">Horario</td><td align="right" style="border-top:1px solid #f1f5f9;">${p.horario}</td></tr>
    </table>
    <p style="margin:20px 0 0;color:${p.aplicaReembolso ? '#047857' : '#b45309'};font-size:13px;">
      ${
        p.aplicaReembolso
          ? '✓ Se procesó el reembolso completo según la política de cancelación.'
          : '⚠️ Por política de cancelación (menos de 12 horas), no aplica reembolso.'
      }
    </p>
  `);
}
