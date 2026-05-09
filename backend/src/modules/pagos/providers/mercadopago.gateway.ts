/**
 * MercadoPagoGateway — integración con Mercado Pago.
 *
 * Documentación: https://www.mercadopago.com.co/developers
 *
 * Diseño defensivo: igual que WompiGateway. Si falta MP_ACCESS_TOKEN,
 * available() devuelve false y el factory hace fallback automático.
 *
 * Para activar: PAYMENT_PROVIDER=mercado_pago + MP_ACCESS_TOKEN.
 */
import type {
  ChargeRequest,
  ChargeResult,
  PaymentGateway,
  RefundRequest,
  RefundResult,
  WebhookEvent,
} from '../gateway.types';

interface MercadoPagoConfig {
  accessToken: string;
  baseUrl: string; // https://api.mercadopago.com
  notificationUrl?: string;
}

export class MercadoPagoGateway implements PaymentGateway {
  readonly name = 'mercado_pago';

  constructor(private cfg: MercadoPagoConfig) {}

  available(): boolean {
    return Boolean(this.cfg.accessToken && this.cfg.baseUrl);
  }

  async charge(req: ChargeRequest): Promise<ChargeResult> {
    if (!this.available()) {
      return {
        estado: 'RECHAZADO',
        referenciaExterna: '',
        mensaje: 'Mercado Pago no está configurado',
      };
    }

    try {
      // Creamos una preference (Checkout Pro). El usuario completa el pago
      // en la URL de MP y la confirmación llega por webhook.
      const resp = await fetch(`${this.cfg.baseUrl}/checkout/preferences`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${this.cfg.accessToken}`,
        },
        body: JSON.stringify({
          items: [
            {
              title: req.descripcion,
              quantity: 1,
              unit_price: req.monto,
              currency_id: 'COP',
            },
          ],
          payer: {
            name: req.cliente.nombre,
            email: req.cliente.correo,
          },
          external_reference: req.referenciaInterna,
          notification_url: this.cfg.notificationUrl,
        }),
      });

      if (!resp.ok) {
        return {
          estado: 'RECHAZADO',
          referenciaExterna: '',
          mensaje: `Mercado Pago rechazó la creación (HTTP ${resp.status})`,
        };
      }

      const data = (await resp.json()) as { id: string; init_point: string };
      return {
        estado: 'PENDIENTE',
        referenciaExterna: data.id,
        mensaje: 'Esperando confirmación de Mercado Pago (webhook)',
        raw: data,
      };
    } catch (err) {
      return {
        estado: 'RECHAZADO',
        referenciaExterna: '',
        mensaje: `No fue posible contactar a Mercado Pago: ${String(err)}`,
      };
    }
  }

  async refund(req: RefundRequest): Promise<RefundResult> {
    if (!this.available()) {
      return { estado: 'RECHAZADO', mensaje: 'Mercado Pago no está configurado' };
    }
    try {
      const resp = await fetch(`${this.cfg.baseUrl}/v1/payments/${req.referenciaExterna}/refunds`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${this.cfg.accessToken}`,
        },
        body: JSON.stringify({ amount: req.monto }),
      });
      if (!resp.ok) {
        return {
          estado: 'RECHAZADO',
          mensaje: `Mercado Pago rechazó el reembolso (HTTP ${resp.status})`,
        };
      }
      const data = (await resp.json()) as { id: number; status: string };
      return {
        estado: data.status === 'approved' ? 'REEMBOLSADO' : 'PENDIENTE',
        referenciaReembolso: String(data.id),
      };
    } catch (err) {
      return {
        estado: 'RECHAZADO',
        mensaje: `Error de red: ${String(err)}`,
      };
    }
  }

  parseWebhook(_headers: Record<string, string>, body: unknown): WebhookEvent | null {
    try {
      // Mercado Pago notifica con { type, data: { id } } y luego se debe
      // consultar /v1/payments/:id para conocer el estado real.
      // Aquí parseamos lo que llega; el controlador puede luego llamar a fetchPayment().
      const evt = body as { type?: string; action?: string; data?: { id?: string | number } };
      if (!evt.data?.id) return null;
      const id = String(evt.data.id);
      // Sin firma estricta en la versión básica; se puede añadir HMAC con MP_WEBHOOK_SECRET.
      return {
        referenciaExterna: id,
        estado: 'PENDIENTE', // se resuelve haciendo fetch al endpoint /payments/:id
        raw: body,
      };
    } catch {
      return null;
    }
  }
}
