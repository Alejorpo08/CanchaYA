import type { Request, Response } from 'express';
import { asyncHandler } from '../../utils/asyncHandler';
import { getPaymentGateway } from './gateway.factory';
import { aplicarEventoPago } from './pagos.service';

/**
 * POST /pagos/webhook
 *
 * Endpoint público (sin auth JWT) para recibir notificaciones de la pasarela.
 *
 * Comportamiento:
 *   • Si el provider activo no implementa parseWebhook (ej. Mock), responde 204.
 *   • Si la firma es inválida → 200 (para que la pasarela no reintente).
 *   • Si todo va bien → aplica el evento al pago y devuelve 200.
 *
 * Importante: jamás devolver 4xx/5xx por errores transitorios — eso causa
 * que las pasarelas reintenten en bucle.
 */
export const webhook = asyncHandler(async (req: Request, res: Response) => {
  const gateway = getPaymentGateway();

  if (!gateway.parseWebhook) {
    // Provider no soporta webhooks (ej. Mock): se ignora silenciosamente.
    return res.status(204).end();
  }

  const headers: Record<string, string> = {};
  for (const [k, v] of Object.entries(req.headers)) {
    if (typeof v === 'string') headers[k] = v;
    else if (Array.isArray(v)) headers[k] = v.join(',');
  }

  const evento = gateway.parseWebhook(headers, req.body);
  if (!evento) {
    // Firma inválida o payload no parseable. Respondemos 200 para no causar reintentos.
    console.warn(`[webhook ${gateway.name}] payload inválido o firma incorrecta`);
    return res.status(200).json({ received: false });
  }

  const result = await aplicarEventoPago(evento);
  console.log(`[webhook ${gateway.name}] ${evento.referenciaExterna} → ${result.motivo}`);
  return res.status(200).json({ received: true, ...result });
});

/**
 * GET /pagos/info — diagnóstico admin: muestra el provider activo
 * y si está disponible.
 */
export const info = asyncHandler(async (_req: Request, res: Response) => {
  const gateway = getPaymentGateway();
  res.json({
    provider: gateway.name,
    available: gateway.available(),
    supportsWebhook: typeof gateway.parseWebhook === 'function',
  });
});
