/**
 * UC-03 — Consultar disponibilidad (FRQ-03).
 *
 * Filtros por deporte, fecha y franja horaria.
 * Grilla con colores según el SRS:
 *   verde  → DISPONIBLE
 *   rojo   → OCUPADA
 *   gris   → FUERA_DE_HORARIO
 */
import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { disponibilidadApi } from '../lib/reservasApi';
import type { CanchaDisponibilidad, Deporte, FranjaDisponibilidad } from '../types';
import { formatCOP, formatDeporte, formatHora, hoyISO } from '../lib/format';
import { getErrorMessage } from '../lib/api';

const DEPORTES: Deporte[] = ['FUTBOL', 'BALONCESTO', 'TENIS', 'VOLEIBOL'];

export default function DisponibilidadPage() {
  const navigate = useNavigate();
  const [fecha, setFecha] = useState(hoyISO());
  const [deporte, setDeporte] = useState<Deporte | ''>('');
  const [horaFiltro, setHoraFiltro] = useState<string>('');
  const [canchas, setCanchas] = useState<CanchaDisponibilidad[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelado = false;
    (async () => {
      setLoading(true);
      setError(null);
      try {
        const data = await disponibilidadApi.consultar({
          fecha,
          deporte: deporte || undefined,
          horaInicio: horaFiltro ? Number(horaFiltro) : undefined,
        });
        if (!cancelado) setCanchas(data.canchas);
      } catch (err) {
        if (!cancelado) setError(getErrorMessage(err));
      } finally {
        if (!cancelado) setLoading(false);
      }
    })();
    return () => {
      cancelado = true;
    };
  }, [fecha, deporte, horaFiltro]);

  const sinResultados = !loading && canchas.length === 0;

  const horasDisponibles = useMemo(
    () => Array.from({ length: 16 }, (_, i) => i + 6),
    []
  );

  const handleReservar = (canchaId: string, franja: FranjaDisponibilidad) => {
    if (franja.estado !== 'DISPONIBLE') return;
    const params = new URLSearchParams({
      canchaId,
      fecha,
      horaInicio: String(franja.horaInicio),
      tarifa: String(franja.tarifa),
    });
    navigate(`/reservar?${params.toString()}`);
  };

  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-2xl font-bold text-slate-900">Reservar cancha</h1>
        <p className="text-sm text-slate-600 mt-1">
          Filtra por deporte, fecha y franja horaria. Selecciona una franja{' '}
          <span className="text-emerald-700 font-semibold">disponible</span> para reservar.
        </p>
      </header>

      <section className="card">
        <div className="grid gap-4 md:grid-cols-3">
          <div>
            <label className="label">Deporte</label>
            <select
              value={deporte}
              onChange={(e) => setDeporte(e.target.value as Deporte | '')}
              className="input-field mt-1"
            >
              <option value="">Todos</option>
              {DEPORTES.map((d) => (
                <option key={d} value={d}>
                  {formatDeporte(d)}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="label">Fecha</label>
            <input
              type="date"
              min={hoyISO()}
              value={fecha}
              onChange={(e) => setFecha(e.target.value)}
              className="input-field mt-1"
            />
          </div>
          <div>
            <label className="label">Franja horaria (opcional)</label>
            <select
              value={horaFiltro}
              onChange={(e) => setHoraFiltro(e.target.value)}
              className="input-field mt-1"
            >
              <option value="">Cualquier hora</option>
              {horasDisponibles.map((h) => (
                <option key={h} value={h}>
                  {formatHora(h)} – {formatHora(h + 1)}
                </option>
              ))}
            </select>
          </div>
        </div>
      </section>

      {loading && (
        <div className="text-center text-sm text-slate-500 py-12">
          Cargando disponibilidad…
        </div>
      )}
      {error && (
        <div className="rounded-lg bg-red-50 border border-red-200 px-3 py-2 text-sm text-red-700">
          {error}
        </div>
      )}

      {sinResultados && !error && (
        <div className="card text-center py-10">
          <p className="text-slate-700 font-medium">
            No hay canchas disponibles para los filtros seleccionados.
          </p>
          <p className="text-sm text-slate-500 mt-1">Modifica los filtros e intenta nuevamente.</p>
        </div>
      )}

      <div className="space-y-4">
        {canchas.map((c) => (
          <article key={c.canchaId} className="card">
            <div className="flex items-start justify-between mb-3">
              <div>
                <h3 className="font-semibold text-slate-900">{c.nombre}</h3>
                <p className="text-xs text-slate-500">
                  {formatDeporte(c.deporte)} · capacidad {c.capacidad}
                </p>
              </div>
            </div>
            <div className="grid grid-cols-4 gap-2 sm:grid-cols-6 md:grid-cols-8">
              {c.franjas.map((f) => {
                const base =
                  'rounded-md py-2 px-2 text-xs text-center font-medium transition-colors';
                const styles =
                  f.estado === 'DISPONIBLE'
                    ? 'bg-emerald-100 hover:bg-emerald-200 text-emerald-800 cursor-pointer ring-1 ring-emerald-200'
                    : f.estado === 'OCUPADA'
                    ? 'bg-red-100 text-red-700 cursor-not-allowed ring-1 ring-red-200'
                    : 'bg-slate-100 text-slate-400 cursor-not-allowed';
                return (
                  <button
                    key={f.horaInicio}
                    type="button"
                    disabled={f.estado !== 'DISPONIBLE'}
                    onClick={() => handleReservar(c.canchaId, f)}
                    className={`${base} ${styles}`}
                    title={
                      f.estado === 'DISPONIBLE'
                        ? `Reservar a las ${formatHora(f.horaInicio)} · ${formatCOP(f.tarifa)}`
                        : f.estado === 'OCUPADA'
                        ? 'Franja ocupada'
                        : 'Fuera de horario'
                    }
                  >
                    <div>{formatHora(f.horaInicio)}</div>
                    {f.estado === 'DISPONIBLE' && (
                      <div className="text-[10px] opacity-80 mt-0.5">
                        {formatCOP(f.tarifa)}
                      </div>
                    )}
                  </button>
                );
              })}
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}
