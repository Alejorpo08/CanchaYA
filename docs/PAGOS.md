# Pasarela de pago — Guía de configuración

CanchaYa implementa el patrón **Strategy** para la pasarela de pago: el módulo de
reservas habla con una interfaz `PaymentGateway`, y el provider real se elige por
configuración. Esto permite **activar, desactivar o cambiar** la pasarela sin tocar
código.

> **Diseño defensivo:** si el provider real no está bien configurado (faltan
> credenciales, no responde, etc.), el sistema hace **fallback automático al
> MockGateway** y registra una advertencia. Nunca rompe la app.

---

## 1. Provider activo

Se selecciona con la variable `PAYMENT_PROVIDER`:

| Valor          | Descripción                                                 | Requiere credenciales |
| -------------- | ----------------------------------------------------------- | --------------------- |
| `mock`         | Pasarela simulada (por defecto). Aprueba ~95% de los cobros. | No                    |
| `wompi`        | Wompi (Bancolombia). Flujo Checkout + webhook.              | `WOMPI_PUBLIC_KEY` + `WOMPI_PRIVATE_KEY` + `WOMPI_EVENTS_SECRET` |
| `mercado_pago` | Mercado Pago Checkout Pro + webhook.                         | `MP_ACCESS_TOKEN` |

---

## 2. Cómo desactivar la pasarela real (volver al Mock)

Tres formas, todas equivalentes:

```env
# Opción A — el valor por defecto
PAYMENT_PROVIDER=mock

# Opción B — dejar vacío el provider real (forza fallback)
PAYMENT_PROVIDER=wompi
WOMPI_PUBLIC_KEY=
WOMPI_PRIVATE_KEY=
# El factory imprime: "⚠️ PAYMENT_PROVIDER=wompi pero faltan credenciales. Usando Mock como fallback."

# Opción C — borrar la variable PAYMENT_PROVIDER del .env
# El default es "mock"
```

Con cualquiera de estas opciones la app sigue funcionando normalmente. Las
reservas se procesan, los pagos quedan APROBADOS al instante y los reembolsos
funcionan en simulación. **Nada en la UI cambia.**

---

## 3. Cómo activar Wompi (sandbox)

```env
PAYMENT_PROVIDER=wompi
WOMPI_BASE_URL=https://sandbox.wompi.co/v1
WOMPI_PUBLIC_KEY=pub_test_xxxxx
WOMPI_PRIVATE_KEY=prv_test_xxxxx
WOMPI_EVENTS_SECRET=secret_xxxxx
```

1. Crear cuenta en [comercios.wompi.co](https://comercios.wompi.co/) (sandbox).
2. Copiar las llaves desde el dashboard.
3. Configurar el webhook apuntando a `https://TU_DOMINIO/api/v1/pagos/webhook`.
4. Reiniciar el backend.

Para producción usa `WOMPI_BASE_URL=https://production.wompi.co/v1` y las llaves
`pub_prod_xxxxx` / `prv_prod_xxxxx`.

---

## 4. Cómo activar Mercado Pago

```env
PAYMENT_PROVIDER=mercado_pago
MP_BASE_URL=https://api.mercadopago.com
MP_ACCESS_TOKEN=APP_USR-xxxxx
MP_WEBHOOK_URL=https://TU_DOMINIO/api/v1/pagos/webhook
```

1. Crear cuenta en [mercadopago.com.co/developers](https://www.mercadopago.com.co/developers).
2. Copiar el `ACCESS_TOKEN` (test o producción).
3. Configurar el webhook desde el panel de aplicaciones de MP.
4. Reiniciar el backend.

---

## 5. Verificar el provider activo

```bash
curl http://localhost:4000/api/v1/pagos/info \
     -H "Authorization: Bearer <admin-jwt>"
```

Respuesta:
```json
{
  "provider": "wompi",
  "available": true,
  "supportsWebhook": true
}
```

Si `available` es `false`, el sistema está usando el Mock como fallback aunque
`provider` indique otro nombre.

---

## 6. Webhook

`POST /api/v1/pagos/webhook` es **público** (sin JWT) porque la pasarela lo invoca
directamente. Cada provider verifica la firma propia:

- **Wompi:** valida `signature.checksum` con `WOMPI_EVENTS_SECRET` (HMAC-SHA256).
- **Mercado Pago:** parsea `data.id` y opcionalmente verifica firma futura.
- **Mock:** no soporta webhook (responde 204).

El handler es **idempotente**: aplicar el mismo evento dos veces no cambia el
estado. Y nunca devuelve códigos 4xx/5xx por errores transitorios — eso causaría
reintentos infinitos en la pasarela.

---

## 7. Cómo añadir un nuevo provider (ePayco, PayU, etc.)

1. Crear `backend/src/modules/pagos/providers/miprovider.gateway.ts` que implemente
   la interfaz `PaymentGateway`.
2. Registrarlo en `gateway.factory.ts → buildGateway()`:
   ```ts
   case 'mi_provider': {
     const gw = new MiProviderGateway({ ... });
     if (!gw.available()) {
       console.warn('⚠️  ...');
       return mock;
     }
     return gw;
   }
   ```
3. Añadir el valor al enum `PAYMENT_PROVIDER` en `config/env.ts`.
4. Documentar las variables nuevas aquí.

El módulo de reservas **no necesita cambios**.

---

## 8. Tests

Las pruebas de la pasarela están en `backend/tests/pagos.gateway.test.ts`:

- Cada provider implementa la interfaz.
- `available()` refleja la configuración real.
- `charge()` y `refund()` no lanzan excepciones cuando faltan credenciales —
  devuelven `RECHAZADO` con un mensaje claro.
- Lógica de fallback al Mock funciona en todos los escenarios.

Ejecutar con:
```bash
cd backend
npm test
```
