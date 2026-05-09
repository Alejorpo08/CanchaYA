/**
 * Contrato de la pasarela de pago (patrón Strategy).
 *
 * Toda implementación (Mock, Wompi, Mercado Pago, ePayco, etc.) cumple
 * esta interfaz, lo que permite intercambiarlas o desactivarlas sin
 * modificar el código que cobra/refunda (módulo de reservas).
 *
 * Diseño defensivo:
 *   • Si el provider no está configurado o falla, devuelve resultado
 *     con `aprobado: false` en vez de lanzar — el caller decide qué hacer.
 *   • Cada provider expone `available()` para que el sistema sepa si está listo.
 */
import type { MetodoPago } from '@prisma/client';

export type PagoEstadoExterno = 'APROBADO' | 'RECHAZADO' | 'PENDIENTE';

export interface ChargeRequest {
  monto: number;                    // en COP, sin decimales
  metodo: MetodoPago;
  referenciaInterna: string;        // codigo de la reserva (idempotency key sugerido)
  descripcion: string;              // visible en el extracto
  cliente: {
    nombre: string;
    correo: string;
    telefono?: string;
  };
}

export interface ChargeResult {
  estado: PagoEstadoExterno;        // APROBADO | RECHAZADO | PENDIENTE
  referenciaExterna: string;        // ID retornado por la pasarela
  mensaje?: string;                 // detalle (usar para razones de rechazo)
  raw?: unknown;                    // payload crudo para logs/debugging
}

export interface RefundRequest {
  referenciaExterna: string;        // ID original de la transacción aprobada
  monto: number;
}

export interface RefundResult {
  estado: 'REEMBOLSADO' | 'PENDIENTE' | 'RECHAZADO';
  referenciaReembolso?: string;
  mensaje?: string;
}

export interface WebhookEvent {
  /**
   * Datos normalizados después de validar la firma.
   * El controlador del webhook usa esto para actualizar el pago.
   */
  referenciaExterna: string;
  estado: PagoEstadoExterno;
  monto?: number;
  raw: unknown;
}

export interface PaymentGateway {
  /** Identificador del proveedor (mock, wompi, mercado_pago, etc.) */
  readonly name: string;

  /**
   * ¿Está listo para procesar pagos? Si devuelve false, el factory
   * automáticamente hará fallback al Mock para no bloquear al sistema.
   */
  available(): boolean;

  /** Cobrar al cliente */
  charge(req: ChargeRequest): Promise<ChargeResult>;

  /** Reembolso completo o parcial */
  refund(req: RefundRequest): Promise<RefundResult>;

  /**
   * Validar y parsear un webhook entrante. Si la firma es inválida
   * o el payload no se puede parsear, retornar null. El controlador
   * responde 200 OK aunque sea null para evitar reintentos infinitos.
   */
  parseWebhook?(headers: Record<string, string>, body: unknown): WebhookEvent | null;
}
