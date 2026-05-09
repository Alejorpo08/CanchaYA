/**
 * WompiGateway — integración con Wompi (Bancolombia).
 *
 * Documentación: https://docs.wompi.co
 *
 * Diseño defensivo:
 *   • Si faltan credenciales, available() retorna false y el factory
 *     hace fallback a Mock automáticamente.
 *   • Errores HTTP no rompen el flujo: se traducen a `RECHAZADO`.
 *   • Para activar: PAYMENT_PROVIDER=wompi + WOMPI_PUBLIC_KEY + WOMPI_PRIVATE_KEY.
 *
 * Nota: este es un esqueleto funcional. Wompi usa flujo "checkout web" + webhook.
 * El charge() crea un link de pago (no debita inmediatamente). La confirmación
 * llega vía /pagos/webhook.
 */
import crypto from 'crypto';
import type {
  ChargeRequest,
  ChargeResult,
  PaymentGateway,
  RefundRequest,
  RefundResult,
  WebhookEvent,
} from '../gateway.types';

interface WompiConfig {
  publicKey: string;
  privateKey: string;
  eventsSecret: string;
  baseUrl: string; // https://production.wompi.co/v1 o https://sandbox.wompi.co/v1
}

export class WompiGateway implements PaymentGateway {
  readonly name = 'wompi';

  constructor(private cfg: WompiConfig) {}

  available(): boolean {
    return Boolean(this.cfg.publicKey && this.cfg.privateKey && this.cfg.baseUrl);
  }

  async charge(req: ChargeRequest): Promise<ChargeResult> {
    if (!this.available()) {
      return {
        estado: 'RECHAZADO',
        referenciaExterna: '',
        mensaje: 'Wompi no está configurado',
      };
    }

    try {
      // En Wompi se cobra creando un payment_link que el usuario abre,
      // o creando una transacción con un token previo. Aquí usamos el
      // primer enfoque por simplicidad. La confirmación real llega por webhook.
      const resp = await fetch(`${this.cfg.baseUrl}/payment_links`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${this.cfg.privateKey}`,
        },
        body: JSON.stringify({
          name: req.descripcion,
          description: `Reserva ${req.referenciaInterna}`,
          single_use: true,
          collect_shipping: false,
          currency: 'COP',
          amount_in_cents: Math.round(req.monto * 100),
          customer_email: req.cliente.correo,
        }),
      });

      if (!resp.ok) {
        const detail = await resp.text();
        return {
          estado: 'RECHAZADO',
          referenciaExterna: '',
          mensaje: `Wompi rechazó la transacción (HTTP ${resp.status})`,
          raw: detail,
        };
      }

      const data = (await resp.json()) as { data: { id: string } };
      // El estado real llega por webhook → reportamos como PENDIENTE
      return {
        estado: 'PENDIENTE',
        referenciaExterna: data.data.id,
        mensaje: 'Esperando confirmación de Wompi (webhook)',
        raw: data,
      };
    } catch (err) {
      return {
        estado: 'RECHAZADO',
        referenciaExterna: '',
        mensaje: 'No fue posible contactar a Wompi',
        raw: { error: String(err) },
      };
    }
  }

  async refund(req: RefundRequest): Promise<RefundResult> {
    if (!this.available()) {
      return { estado: 'RECHAZADO', mensaje: 'Wompi no está configurado' };
    }
    try {
      const resp = await fetch(`${this.cfg.baseUrl}/transactions/${req.referenciaExterna}/void`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${this.cfg.privateKey}`,
        },
      });
      if (!resp.ok) {
        return {
          estado: 'RECHAZADO',
          mensaje: `Wompi rechazó el reembolso (HTTP ${resp.status})`,
        };
      }
      const data = (await resp.json()) as { data: { id: string } };
      return {
        estado: 'PENDIENTE',
        referenciaReembolso: data.data.id,
        mensaje: 'Reembolso pendiente de procesamiento',
      };
    } catch (err) {
      return {
        estado: 'RECHAZADO',
        mensaje: `Error de red: ${String(err)}`,
      };
    }
  }

  parseWebhook(headers: Record<string, string>, body: unknown): WebhookEvent | null {
    if (!this.cfg.eventsSecret) return null;

    // Wompi firma con HMAC-SHA256 sobre los campos críticos.
    // checksum recibido en el body.signature.checksum.
    try {
      const payload = body as {
        event: string;
        data: { transaction: { id: string; status: string; amount_in_cents: number } };
        signature: { checksum: string; properties: string[] };
        timestamp: number;
      };

      const propsConcat = payload.signature.properties
        .map((p) => {
          // p es algo como "transaction.id"
          const [obj, field] = p.split('.');
          return (payload.data as Record<string, Record<string, unknown>>)[obj]?.[field];
        })
        .join('');
      const toSign = propsConcat + payload.timestamp + this.cfg.eventsSecret;
      const expected = crypto.createHash('sha256').update(toSign).digest('hex');

      if (expected !== payload.signature.checksum) return null;

      const t = payload.data.transaction;
      const estado = t.status === 'APPROVED' ? 'APROBADO' : t.status === 'DECLINED' ? 'RECHAZADO' : 'PENDIENTE';

      return {
        referenciaExterna: t.id,
        estado,
        monto: t.amount_in_cents / 100,
        raw: payload,
      };
    } catch {
      return null;
    }
  }
}
