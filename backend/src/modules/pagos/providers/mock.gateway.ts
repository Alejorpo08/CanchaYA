/**
 * MockGateway — pasarela simulada para desarrollo y tests.
 *
 * • Aprueba ~95% de las transacciones; rechaza el resto para poder
 *   probar UC-04 FA1 (pago rechazado).
 * • Siempre disponible.
 * • Reembolsos siempre exitosos.
 * • No lee credenciales — funciona out-of-the-box.
 */
import { randomBytes } from 'crypto';
import type {
  ChargeRequest,
  ChargeResult,
  PaymentGateway,
  RefundRequest,
  RefundResult,
} from '../gateway.types';

interface MockOptions {
  approvalRate?: number; // 0..1
}

export class MockGateway implements PaymentGateway {
  readonly name = 'mock';
  private approvalRate: number;

  constructor(opts: MockOptions = {}) {
    this.approvalRate = opts.approvalRate ?? 0.95;
  }

  available(): boolean {
    return true;
  }

  async charge(req: ChargeRequest): Promise<ChargeResult> {
    await new Promise((r) => setTimeout(r, 80));
    const aprobado = Math.random() < this.approvalRate;
    const ref = `MOCK-${req.metodo}-${Date.now()}-${randomBytes(2).toString('hex')}`;
    return {
      estado: aprobado ? 'APROBADO' : 'RECHAZADO',
      referenciaExterna: ref,
      mensaje: aprobado ? 'Aprobado (mock)' : 'Fondos insuficientes (mock)',
      raw: { simulated: true, request: req },
    };
  }

  async refund(req: RefundRequest): Promise<RefundResult> {
    await new Promise((r) => setTimeout(r, 60));
    return {
      estado: 'REEMBOLSADO',
      referenciaReembolso: `MOCK-REF-${Date.now()}`,
      mensaje: 'Reembolso simulado',
    };
  }
}
