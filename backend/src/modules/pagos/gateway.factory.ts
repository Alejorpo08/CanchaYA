/**
 * Factory que selecciona el PaymentGateway activo según el env.
 *
 * Comportamiento defensivo:
 *   1. Lee PAYMENT_PROVIDER.
 *   2. Construye el provider solicitado.
 *   3. Si el provider no está disponible (ej. faltan credenciales),
 *      hace fallback al MockGateway y loguea una advertencia.
 *   4. Esto garantiza que el sistema NUNCA se rompe por configuración
 *      incompleta de pasarela.
 *
 * Uso:
 *   import { getPaymentGateway } from './pagos/gateway.factory';
 *   const gw = getPaymentGateway();
 *   await gw.charge({ ... });
 *
 * Para tests: getPaymentGateway({ override: new MockGateway() }).
 */
import { env } from '../../config/env';
import type { PaymentGateway } from './gateway.types';
import { MockGateway } from './providers/mock.gateway';
import { WompiGateway } from './providers/wompi.gateway';
import { MercadoPagoGateway } from './providers/mercadopago.gateway';

let cached: PaymentGateway | null = null;

export function buildGateway(): PaymentGateway {
  const mock = new MockGateway({ approvalRate: env.PAYMENT_MOCK_APPROVAL_RATE });

  switch (env.PAYMENT_PROVIDER) {
    case 'wompi': {
      const gw = new WompiGateway({
        publicKey: env.WOMPI_PUBLIC_KEY,
        privateKey: env.WOMPI_PRIVATE_KEY,
        eventsSecret: env.WOMPI_EVENTS_SECRET,
        baseUrl: env.WOMPI_BASE_URL,
      });
      if (!gw.available()) {
        console.warn(
          '⚠️  PAYMENT_PROVIDER=wompi pero faltan credenciales. Usando Mock como fallback.'
        );
        return mock;
      }
      return gw;
    }
    case 'mercado_pago': {
      const gw = new MercadoPagoGateway({
        accessToken: env.MP_ACCESS_TOKEN,
        baseUrl: env.MP_BASE_URL,
        notificationUrl: env.MP_WEBHOOK_URL || undefined,
      });
      if (!gw.available()) {
        console.warn(
          '⚠️  PAYMENT_PROVIDER=mercado_pago pero falta MP_ACCESS_TOKEN. Usando Mock como fallback.'
        );
        return mock;
      }
      return gw;
    }
    case 'mock':
    default:
      return mock;
  }
}

export function getPaymentGateway(opts?: { override?: PaymentGateway }): PaymentGateway {
  if (opts?.override) return opts.override;
  if (!cached) cached = buildGateway();
  return cached;
}

/**
 * Reinicia el gateway cacheado. Útil para tests que cambian el env.
 */
export function resetGatewayCache(): void {
  cached = null;
}
