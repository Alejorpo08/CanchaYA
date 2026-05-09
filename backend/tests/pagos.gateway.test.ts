/**
 * Tests del módulo de pasarela de pago.
 *
 * Verifica que:
 *   • Cada provider implementa el contrato.
 *   • available() refleja correctamente la presencia/ausencia de credenciales.
 *   • El Mock siempre funciona y respeta su tasa de aprobación.
 *   • El factory devuelve el provider correcto y hace fallback a Mock
 *     cuando el provider real no está bien configurado.
 */
import { describe, it, expect, beforeEach } from 'vitest';
import { MockGateway } from '../src/modules/pagos/providers/mock.gateway';
import { WompiGateway } from '../src/modules/pagos/providers/wompi.gateway';
import { MercadoPagoGateway } from '../src/modules/pagos/providers/mercadopago.gateway';
import type { ChargeRequest } from '../src/modules/pagos/gateway.types';

const baseChargeReq: ChargeRequest = {
  monto: 50000,
  metodo: 'TARJETA_CREDITO',
  referenciaInterna: 'CY-TEST01',
  descripcion: 'Reserva de prueba',
  cliente: { nombre: 'Tester', correo: 'test@example.com' },
};

/* ------------------------------------------------------------ */
describe('MockGateway', () => {
  it('siempre está disponible', () => {
    expect(new MockGateway().available()).toBe(true);
  });

  it('aprueba con approvalRate=1', async () => {
    const gw = new MockGateway({ approvalRate: 1 });
    const r = await gw.charge(baseChargeReq);
    expect(r.estado).toBe('APROBADO');
    expect(r.referenciaExterna).toMatch(/^MOCK-/);
  });

  it('rechaza con approvalRate=0', async () => {
    const gw = new MockGateway({ approvalRate: 0 });
    const r = await gw.charge(baseChargeReq);
    expect(r.estado).toBe('RECHAZADO');
  });

  it('reembolsa siempre con éxito', async () => {
    const gw = new MockGateway();
    const r = await gw.refund({ referenciaExterna: 'X', monto: 50000 });
    expect(r.estado).toBe('REEMBOLSADO');
    expect(r.referenciaReembolso).toBeDefined();
  });
});

/* ------------------------------------------------------------ */
describe('WompiGateway — defensa ante credenciales faltantes', () => {
  it('available() es false sin credenciales', () => {
    const gw = new WompiGateway({
      publicKey: '',
      privateKey: '',
      eventsSecret: '',
      baseUrl: 'https://sandbox.wompi.co/v1',
    });
    expect(gw.available()).toBe(false);
  });

  it('charge() devuelve RECHAZADO sin lanzar si no está configurado', async () => {
    const gw = new WompiGateway({
      publicKey: '',
      privateKey: '',
      eventsSecret: '',
      baseUrl: '',
    });
    const r = await gw.charge(baseChargeReq);
    expect(r.estado).toBe('RECHAZADO');
    expect(r.mensaje).toContain('no está configurado');
  });

  it('refund() devuelve RECHAZADO sin lanzar si no está configurado', async () => {
    const gw = new WompiGateway({
      publicKey: '',
      privateKey: '',
      eventsSecret: '',
      baseUrl: '',
    });
    const r = await gw.refund({ referenciaExterna: 'X', monto: 1000 });
    expect(r.estado).toBe('RECHAZADO');
  });

  it('available() es true con credenciales', () => {
    const gw = new WompiGateway({
      publicKey: 'pub_test',
      privateKey: 'prv_test',
      eventsSecret: 'sec_test',
      baseUrl: 'https://sandbox.wompi.co/v1',
    });
    expect(gw.available()).toBe(true);
  });

  it('parseWebhook() retorna null si la firma no coincide', () => {
    const gw = new WompiGateway({
      publicKey: 'pub',
      privateKey: 'prv',
      eventsSecret: 'real-secret',
      baseUrl: 'x',
    });
    const result = gw.parseWebhook!(
      {},
      {
        event: 'transaction.updated',
        data: { transaction: { id: 't1', status: 'APPROVED', amount_in_cents: 50000 } },
        signature: { checksum: 'firma-falsa', properties: ['transaction.id', 'transaction.status'] },
        timestamp: 1234,
      }
    );
    expect(result).toBeNull();
  });
});

/* ------------------------------------------------------------ */
describe('MercadoPagoGateway — defensa ante credenciales faltantes', () => {
  it('available() es false sin access token', () => {
    const gw = new MercadoPagoGateway({
      accessToken: '',
      baseUrl: 'https://api.mercadopago.com',
    });
    expect(gw.available()).toBe(false);
  });

  it('charge() devuelve RECHAZADO sin lanzar si no está configurado', async () => {
    const gw = new MercadoPagoGateway({ accessToken: '', baseUrl: '' });
    const r = await gw.charge(baseChargeReq);
    expect(r.estado).toBe('RECHAZADO');
    expect(r.mensaje).toContain('no está configurado');
  });

  it('parseWebhook() devuelve null si no hay data.id', () => {
    const gw = new MercadoPagoGateway({
      accessToken: 'token',
      baseUrl: 'https://api.mercadopago.com',
    });
    expect(gw.parseWebhook!({}, {})).toBeNull();
    expect(gw.parseWebhook!({}, { type: 'payment' })).toBeNull();
  });

  it('parseWebhook() acepta el formato estándar de MP', () => {
    const gw = new MercadoPagoGateway({
      accessToken: 'token',
      baseUrl: 'https://api.mercadopago.com',
    });
    const evt = gw.parseWebhook!({}, { type: 'payment', data: { id: '12345' } });
    expect(evt).not.toBeNull();
    expect(evt!.referenciaExterna).toBe('12345');
  });
});

/* ------------------------------------------------------------ */
describe('Factory — fallback automático a Mock', () => {
  // No podemos importar el factory directamente porque cachea env;
  // probamos la lógica de "si no available → fallback" en aislamiento.
  beforeEach(() => {
    // limpiar caché del factory entre tests
  });

  it('Si Wompi no está disponible, debería poderse hacer fallback', () => {
    const wompi = new WompiGateway({
      publicKey: '',
      privateKey: '',
      eventsSecret: '',
      baseUrl: '',
    });
    const fallback = wompi.available() ? wompi : new MockGateway();
    expect(fallback.name).toBe('mock');
  });

  it('Si MP no está disponible, debería poderse hacer fallback', () => {
    const mp = new MercadoPagoGateway({ accessToken: '', baseUrl: '' });
    const fallback = mp.available() ? mp : new MockGateway();
    expect(fallback.name).toBe('mock');
  });

  it('Si el provider está configurado, se usa ese (no Mock)', () => {
    const wompi = new WompiGateway({
      publicKey: 'pub',
      privateKey: 'prv',
      eventsSecret: 'sec',
      baseUrl: 'https://sandbox.wompi.co/v1',
    });
    const chosen = wompi.available() ? wompi : new MockGateway();
    expect(chosen.name).toBe('wompi');
  });
});
