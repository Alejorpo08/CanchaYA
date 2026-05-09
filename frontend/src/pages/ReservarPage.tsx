/**
 * UC-04 — Crear reserva (FRQ-04, FRQ-05).
 *
 * Recibe canchaId/fecha/horaInicio/tarifa por query params,
 * confirma con resumen + selector de método de pago.
 */
import { FormEvent, useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { canchasApi, reservasApi } from '../lib/reservasApi';
import type { Cancha, MetodoPago } from '../types';
import {
  formatCOP,
  formatDeporte,
  formatFechaISO,
  formatRango,
} from '../lib/format';
import { getErrorMessage } from '../lib/api';

const METODOS: { value: MetodoPago; label: string; sub: string }[] = [
  { value: 'TARJETA_CREDITO', label: 'Tarjeta de crédito', sub: 'Visa, Mastercard, AmEx' },
  { value: 'TARJETA_DEBITO', label: 'Tarjeta débito', sub: 'Visa, Mastercard' },
  { value: 'PSE', label: 'PSE', sub: 'Pago desde tu banco' },
];

export default function ReservarPage() {
  const [params] = useSearchParams();
  const navigate = useNavigate();

  const canchaId = params.get('canchaId') || '';
  const fecha = params.get('fecha') || '';
  const horaInicio = Number(params.get('horaInicio') ?? -1);
  const tarifaQuery = Number(params.get('tarifa') ?? 0);

  const [cancha, setCancha] = useState<Cancha | null>(null);
  const [metodo, setMetodo] = useState<MetodoPago>('TARJETA_CREDITO');
  const [aceptaPolitica, setAceptaPolitica] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!canchaId) return;
    canchasApi.get(canchaId).then(setCancha).catch(() => setCancha(null));
  }, [canchaId]);

  if (!canchaId || !fecha || horaInicio < 0) {
    return (
      <div className="card text-center py-10">
        <p className="text-slate-700 font-medium">Datos de reserva incompletos.</p>
        <Link to="/disponibilidad" className="text-brand-700 hover:underline text-sm">
          Volver a disponibilidad
        </Link>
      </div>
    );
  }

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      const reserva = await reservasApi.crear({
        canchaId,
        fecha,
        horaInicio,
        metodoPago: metodo,
      });
      navigate(`/mis-reservas?nueva=${reserva.codigo}`);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <header>
        <h1 className="text-2xl font-bold text-slate-900">Confirmar reserva</h1>
        <p className="text-sm text-slate-600 mt-1">
          Revisa los detalles y selecciona un método de pago.
        </p>
      </header>

      <section className="card">
        <h3 className="font-semibold text-slate-900 mb-3">Resumen</h3>
        <dl className="grid gap-2 text-sm">
          <Row label="Cancha" value={cancha?.nombre ?? '—'} />
          {cancha && (
            <Row label="Deporte" value={formatDeporte(cancha.deporte)} />
          )}
          <Row label="Fecha" value={formatFechaISO(fecha)} />
          <Row label="Horario" value={formatRango(horaInicio, horaInicio + 1)} />
          <Row label="Tarifa" value={formatCOP(tarifaQuery)} highlight />
        </dl>
      </section>

      <form onSubmit={onSubmit} className="card space-y-4">
        <h3 className="font-semibold text-slate-900">Método de pago</h3>
        <div className="space-y-2">
          {METODOS.map((m) => (
            <label
              key={m.value}
              className={`flex items-center gap-3 rounded-lg border p-3 cursor-pointer transition-colors ${
                metodo === m.value
                  ? 'border-brand-600 bg-brand-50 ring-1 ring-brand-600'
                  : 'border-slate-200 hover:bg-slate-50'
              }`}
            >
              <input
                type="radio"
                name="metodo"
                value={m.value}
                checked={metodo === m.value}
                onChange={() => setMetodo(m.value)}
                className="text-brand-600"
              />
              <div>
                <div className="font-medium text-slate-900">{m.label}</div>
                <div className="text-xs text-slate-500">{m.sub}</div>
              </div>
            </label>
          ))}
        </div>

        <div className="rounded-lg bg-slate-50 p-3 text-xs text-slate-600">
          <strong>Política de cancelación:</strong> Cancelación sin penalización hasta 12 horas antes
          de la reserva. Después de ese plazo, no se realizan reembolsos.
        </div>

        <label className="flex items-start gap-2 text-sm text-slate-700">
          <input
            type="checkbox"
            checked={aceptaPolitica}
            onChange={(e) => setAceptaPolitica(e.target.checked)}
            className="mt-1"
            required
          />
          <span>Acepto la política de cancelación y los términos de SportField.</span>
        </label>

        {error && (
          <div className="rounded-lg bg-red-50 border border-red-200 px-3 py-2 text-sm text-red-700">
            {error}
          </div>
        )}

        <div className="flex justify-between gap-3">
          <Link to="/disponibilidad" className="btn-secondary">
            Volver
          </Link>
          <button
            type="submit"
            disabled={submitting || !aceptaPolitica}
            className="btn-primary"
          >
            {submitting ? 'Procesando pago…' : `Confirmar y pagar ${formatCOP(tarifaQuery)}`}
          </button>
        </div>
      </form>
    </div>
  );
}

function Row({
  label,
  value,
  highlight,
}: {
  label: string;
  value: React.ReactNode;
  highlight?: boolean;
}) {
  return (
    <div className="flex justify-between border-b border-slate-100 pb-2 last:border-0">
      <dt className="text-slate-500">{label}</dt>
      <dd
        className={`font-medium ${
          highlight ? 'text-brand-700 text-base' : 'text-slate-900'
        }`}
      >
        {value}
      </dd>
    </div>
  );
}
