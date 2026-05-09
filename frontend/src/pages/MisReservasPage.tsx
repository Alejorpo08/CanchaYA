/**
 * UC-05 — Mis Reservas (FRQ-06).
 * Lista de reservas del usuario con opción de cancelar
 * (modal de confirmación + información de reembolso).
 */
import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { reservasApi } from '../lib/reservasApi';
import type { Reserva } from '../types';
import {
  badgeReserva,
  formatCOP,
  formatDeporte,
  formatFechaISO,
  formatRango,
} from '../lib/format';
import { getErrorMessage } from '../lib/api';

export default function MisReservasPage() {
  const [reservas, setReservas] = useState<Reserva[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reservaConfirmar, setReservaConfirmar] = useState<Reserva | null>(null);
  const [cancelando, setCancelando] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [params, setParams] = useSearchParams();
  const codigoNuevo = params.get('nueva');

  const cargar = async () => {
    setLoading(true);
    try {
      const data = await reservasApi.mias();
      setReservas(data);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    cargar();
  }, []);

  useEffect(() => {
    if (!codigoNuevo) return;
    setFeedback(`✅ Reserva ${codigoNuevo} creada con éxito.`);
    const t = setTimeout(() => {
      setFeedback(null);
      params.delete('nueva');
      setParams(params, { replace: true });
    }, 6000);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [codigoNuevo]);

  const handleCancelar = async () => {
    if (!reservaConfirmar) return;
    setCancelando(true);
    try {
      const res = await reservasApi.cancelar(reservaConfirmar.id);
      setFeedback(
        res.aplicaReembolso
          ? `Reserva ${res.reserva.codigo} cancelada. Se procesó el reembolso.`
          : `Reserva ${res.reserva.codigo} cancelada. Por política de cancelación, no aplica reembolso.`
      );
      setReservaConfirmar(null);
      await cargar();
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setCancelando(false);
    }
  };

  const ahora = new Date();

  return (
    <div className="space-y-6">
      <header className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Mis reservas</h1>
          <p className="text-sm text-slate-600 mt-1">
            Reservas activas, próximas y canceladas.
          </p>
        </div>
        <Link to="/disponibilidad" className="btn-primary">
          Nueva reserva
        </Link>
      </header>

      {feedback && (
        <div className="rounded-lg bg-emerald-50 border border-emerald-200 px-3 py-2 text-sm text-emerald-800">
          {feedback}
        </div>
      )}
      {error && (
        <div className="rounded-lg bg-red-50 border border-red-200 px-3 py-2 text-sm text-red-700">
          {error}
        </div>
      )}

      {loading ? (
        <div className="text-center text-sm text-slate-500 py-12">Cargando…</div>
      ) : reservas.length === 0 ? (
        <div className="card text-center py-10">
          <p className="text-slate-700 font-medium">Aún no tienes reservas.</p>
          <Link to="/disponibilidad" className="text-brand-700 hover:underline text-sm">
            Reservar tu primera cancha →
          </Link>
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2">
          {reservas.map((r) => {
            const badge = badgeReserva(r.estado);
            const inicio = new Date(`${r.fecha.slice(0, 10)}T00:00:00.000Z`);
            inicio.setUTCHours(r.horaInicio + 5); // → UTC equivalente Colombia
            const horasHasta = (inicio.getTime() - ahora.getTime()) / 3_600_000;
            const cancelable = r.estado === 'CONFIRMADA' && horasHasta > 0;
            const reembolsable = horasHasta >= 12;

            return (
              <article
                key={r.id}
                className={`card flex flex-col justify-between ${
                  r.estado === 'CANCELADA' ? 'opacity-75' : ''
                }`}
              >
                <div>
                  <div className="flex items-start justify-between mb-2">
                    <h3 className="font-semibold text-slate-900">{r.cancha.nombre}</h3>
                    <span
                      className={`text-[10px] uppercase tracking-wide px-2 py-0.5 rounded ring-1 ring-inset ${badge.color}`}
                    >
                      {badge.label}
                    </span>
                  </div>
                  <dl className="text-sm space-y-1 text-slate-600">
                    <div className="flex justify-between">
                      <dt>Código</dt>
                      <dd className="font-mono text-slate-900">{r.codigo}</dd>
                    </div>
                    <div className="flex justify-between">
                      <dt>Deporte</dt>
                      <dd>{formatDeporte(r.cancha.deporte)}</dd>
                    </div>
                    <div className="flex justify-between">
                      <dt>Fecha</dt>
                      <dd>{formatFechaISO(r.fecha)}</dd>
                    </div>
                    <div className="flex justify-between">
                      <dt>Horario</dt>
                      <dd>{formatRango(r.horaInicio, r.horaFin)}</dd>
                    </div>
                    <div className="flex justify-between">
                      <dt>Tarifa</dt>
                      <dd className="font-medium text-slate-900">{formatCOP(r.tarifa)}</dd>
                    </div>
                  </dl>
                </div>
                {cancelable && (
                  <div className="mt-4 pt-3 border-t border-slate-100">
                    <button
                      onClick={() => setReservaConfirmar(r)}
                      className="btn-secondary w-full text-red-600 hover:bg-red-50"
                    >
                      Cancelar reserva
                    </button>
                    <p className="text-[11px] text-slate-500 mt-1 text-center">
                      {reembolsable
                        ? '✓ Cancelación gratuita disponible'
                        : 'Sin reembolso (menos de 12h)'}
                    </p>
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}

      {reservaConfirmar && (
        <ModalCancelar
          reserva={reservaConfirmar}
          loading={cancelando}
          onCancel={() => setReservaConfirmar(null)}
          onConfirm={handleCancelar}
        />
      )}
    </div>
  );
}

function ModalCancelar({
  reserva,
  loading,
  onCancel,
  onConfirm,
}: {
  reserva: Reserva;
  loading: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}) {
  const inicio = new Date(`${reserva.fecha.slice(0, 10)}T00:00:00.000Z`);
  inicio.setUTCHours(reserva.horaInicio + 5);
  const horasHasta = (inicio.getTime() - Date.now()) / 3_600_000;
  const aplicaReembolso = horasHasta >= 12;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 px-4">
      <div className="bg-white rounded-xl shadow-xl max-w-md w-full p-6 space-y-4">
        <h3 className="font-semibold text-slate-900 text-lg">¿Cancelar esta reserva?</h3>
        <p className="text-sm text-slate-600">
          Reserva <span className="font-mono">{reserva.codigo}</span> en{' '}
          <strong>{reserva.cancha.nombre}</strong> el {formatFechaISO(reserva.fecha)} a las{' '}
          {formatRango(reserva.horaInicio, reserva.horaFin)}.
        </p>
        <div
          className={`rounded-lg px-3 py-2 text-sm ${
            aplicaReembolso
              ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
              : 'bg-amber-50 text-amber-800 border border-amber-200'
          }`}
        >
          {aplicaReembolso ? (
            <>✓ Aplica reembolso completo de {formatCOP(reserva.tarifa)}.</>
          ) : (
            <>⚠️ Esta reserva ya está dentro de las 12h previas — no aplica reembolso.</>
          )}
        </div>
        <div className="flex justify-end gap-2">
          <button onClick={onCancel} disabled={loading} className="btn-secondary">
            Volver
          </button>
          <button
            onClick={onConfirm}
            disabled={loading}
            className="btn-primary bg-red-600 hover:bg-red-700"
          >
            {loading ? 'Cancelando…' : 'Sí, cancelar'}
          </button>
        </div>
      </div>
    </div>
  );
}
