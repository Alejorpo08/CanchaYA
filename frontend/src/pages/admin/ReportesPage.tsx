/**
 * UC / FRQ-10 — Panel de reportes administrativos.
 *
 * Muestra:
 *   • KPIs (totales, ingresos, ocupación promedio)
 *   • Mini-gráfico de ingresos por día (SVG inline, sin librerías)
 *   • Tabla de ocupación por cancha
 *   • Listado paginado de reservas con filtros básicos
 */
import { useEffect, useMemo, useState } from 'react';
import {
  reportesApi,
  type IngresoDia,
  type OcupacionCancha,
  type ResumenGeneral,
} from '../../lib/reportesApi';
import { formatCOP, formatDeporte, formatFechaISO, formatRango } from '../../lib/format';
import { getErrorMessage } from '../../lib/api';

function hoyISO() {
  return new Date().toISOString().slice(0, 10);
}
function diasAtrasISO(d: number) {
  const x = new Date();
  x.setDate(x.getDate() - d);
  return x.toISOString().slice(0, 10);
}

export default function ReportesPage() {
  const [desde, setDesde] = useState(diasAtrasISO(30));
  const [hasta, setHasta] = useState(hoyISO());
  const [resumen, setResumen] = useState<ResumenGeneral | null>(null);
  const [ocupacion, setOcupacion] = useState<OcupacionCancha[]>([]);
  const [ingresos, setIngresos] = useState<IngresoDia[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelado = false;
    (async () => {
      setLoading(true);
      setError(null);
      try {
        const rango = { desde, hasta };
        const [r, o, i] = await Promise.all([
          reportesApi.resumen(rango),
          reportesApi.ocupacion(rango),
          reportesApi.ingresos(rango),
        ]);
        if (cancelado) return;
        setResumen(r);
        setOcupacion(o);
        setIngresos(i);
      } catch (err) {
        if (!cancelado) setError(getErrorMessage(err));
      } finally {
        if (!cancelado) setLoading(false);
      }
    })();
    return () => {
      cancelado = true;
    };
  }, [desde, hasta]);

  return (
    <div className="space-y-6">
      <header className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Reportes</h1>
          <p className="text-sm text-slate-600 mt-1">
            Ocupación, ingresos y reservas para SportField.
          </p>
        </div>
        <div className="flex gap-2">
          <div>
            <label className="label text-xs">Desde</label>
            <input
              type="date"
              value={desde}
              max={hasta}
              onChange={(e) => setDesde(e.target.value)}
              className="input-field mt-1"
            />
          </div>
          <div>
            <label className="label text-xs">Hasta</label>
            <input
              type="date"
              value={hasta}
              min={desde}
              max={hoyISO()}
              onChange={(e) => setHasta(e.target.value)}
              className="input-field mt-1"
            />
          </div>
        </div>
      </header>

      {error && (
        <div className="rounded-lg bg-red-50 border border-red-200 px-3 py-2 text-sm text-red-700">
          {error}
        </div>
      )}

      {loading || !resumen ? (
        <div className="card text-center py-12 text-sm text-slate-500">Cargando reportes…</div>
      ) : (
        <>
          <section className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <Kpi label="Reservas totales" value={String(resumen.totalReservas)} sub={`${resumen.confirmadas} confirmadas`} />
            <Kpi label="Ingresos netos" value={formatCOP(resumen.ingresosNetos)} sub={`Reembolsos: ${formatCOP(resumen.reembolsosTotales)}`} highlight />
            <Kpi label="Ocupación promedio" value={`${resumen.ocupacionPromedio}%`} sub={`${resumen.canchasHabilitadas} canchas habilitadas`} />
            <Kpi label="Canceladas" value={String(resumen.canceladas)} sub={`${resumen.completadas} completadas`} />
          </section>

          <section className="card">
            <h3 className="font-semibold text-slate-900 mb-3">Ingresos por día</h3>
            <ChartIngresos data={ingresos} />
          </section>

          <section className="card overflow-x-auto p-0">
            <h3 className="font-semibold text-slate-900 px-4 pt-4">Ocupación por cancha</h3>
            <table className="min-w-full text-sm mt-2">
              <thead className="bg-slate-50 text-slate-600">
                <tr>
                  <th className="text-left font-semibold px-4 py-3">Cancha</th>
                  <th className="text-left font-semibold px-4 py-3">Deporte</th>
                  <th className="text-right font-semibold px-4 py-3">Reservas</th>
                  <th className="text-right font-semibold px-4 py-3">Ingresos</th>
                  <th className="text-left font-semibold px-4 py-3 w-1/3">Ocupación</th>
                </tr>
              </thead>
              <tbody>
                {ocupacion.length === 0 && (
                  <tr>
                    <td colSpan={5} className="px-4 py-8 text-center text-slate-500">
                      Sin datos en este rango.
                    </td>
                  </tr>
                )}
                {ocupacion.map((o) => (
                  <tr key={o.canchaId} className="border-t border-slate-100">
                    <td className="px-4 py-3 font-medium text-slate-900">{o.nombre}</td>
                    <td className="px-4 py-3">{formatDeporte(o.deporte)}</td>
                    <td className="px-4 py-3 text-right">{o.reservas}</td>
                    <td className="px-4 py-3 text-right font-medium">{formatCOP(o.ingresos)}</td>
                    <td className="px-4 py-3">
                      <BarraOcupacion porcentaje={o.ocupacion} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>

          <ListadoReservasSection desde={desde} hasta={hasta} />
        </>
      )}
    </div>
  );
}

/* ----- Sub-componentes ----- */

function Kpi({
  label,
  value,
  sub,
  highlight,
}: {
  label: string;
  value: string;
  sub?: string;
  highlight?: boolean;
}) {
  return (
    <div className={`card ${highlight ? 'bg-brand-50 ring-brand-200' : ''}`}>
      <p className="text-xs uppercase tracking-wide text-slate-500">{label}</p>
      <p className={`text-2xl font-bold mt-1 ${highlight ? 'text-brand-700' : 'text-slate-900'}`}>
        {value}
      </p>
      {sub && <p className="text-xs text-slate-500 mt-1">{sub}</p>}
    </div>
  );
}

function BarraOcupacion({ porcentaje }: { porcentaje: number }) {
  const p = Math.max(0, Math.min(100, porcentaje));
  const color =
    p < 25 ? 'bg-slate-400' : p < 50 ? 'bg-amber-500' : p < 75 ? 'bg-emerald-500' : 'bg-brand-700';
  return (
    <div className="flex items-center gap-2">
      <div className="flex-1 h-2 bg-slate-100 rounded-full overflow-hidden">
        <div className={`h-full ${color} transition-all`} style={{ width: `${p}%` }} />
      </div>
      <span className="text-xs text-slate-600 tabular-nums w-12 text-right">{p}%</span>
    </div>
  );
}

function ChartIngresos({ data }: { data: IngresoDia[] }) {
  if (data.length === 0) {
    return (
      <p className="text-sm text-slate-500 text-center py-8">
        No hay ingresos en este rango.
      </p>
    );
  }
  const max = Math.max(...data.map((d) => d.ingresos), 1);
  const W = 720;
  const H = 160;
  const pad = 24;
  const innerW = W - pad * 2;
  const innerH = H - pad * 2;
  const xStep = data.length > 1 ? innerW / (data.length - 1) : 0;
  const points = data
    .map((d, i) => {
      const x = pad + i * xStep;
      const y = H - pad - (d.ingresos / max) * innerH;
      return `${x},${y}`;
    })
    .join(' ');
  const area = `${pad},${H - pad} ${points} ${pad + (data.length - 1) * xStep},${H - pad}`;

  return (
    <div className="overflow-x-auto">
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-40">
        <polygon points={area} fill="#10b981" fillOpacity="0.15" />
        <polyline points={points} fill="none" stroke="#10b981" strokeWidth="2" />
        {data.map((d, i) => {
          const x = pad + i * xStep;
          const y = H - pad - (d.ingresos / max) * innerH;
          return (
            <g key={d.dia}>
              <circle cx={x} cy={y} r="3" fill="#10b981" />
              {(i === 0 || i === data.length - 1 || i === Math.floor(data.length / 2)) && (
                <text
                  x={x}
                  y={H - 6}
                  fontSize="10"
                  fill="#64748b"
                  textAnchor="middle"
                >
                  {d.dia.slice(5)}
                </text>
              )}
            </g>
          );
        })}
      </svg>
      <div className="flex justify-between text-xs text-slate-500 px-6">
        <span>Mín · {formatCOP(Math.min(...data.map((d) => d.ingresos)))}</span>
        <span>Máx · {formatCOP(max)}</span>
      </div>
    </div>
  );
}

/* ----- Listado paginado ----- */

function ListadoReservasSection({ desde, hasta }: { desde: string; hasta: string }) {
  const [page, setPage] = useState(1);
  const [estado, setEstado] = useState('');
  const [data, setData] = useState<Awaited<ReturnType<typeof reportesApi.reservas>> | null>(null);
  const [loading, setLoading] = useState(false);

  const params = useMemo(
    () => ({
      desde,
      hasta,
      estado: (estado || undefined) as
        | undefined
        | 'CONFIRMADA'
        | 'CANCELADA'
        | 'COMPLETADA'
        | 'PENDIENTE_PAGO',
      page,
      pageSize: 10,
    }),
    [desde, hasta, estado, page]
  );

  useEffect(() => {
    setPage(1);
  }, [desde, hasta, estado]);

  useEffect(() => {
    let cancelado = false;
    setLoading(true);
    reportesApi
      .reservas(params)
      .then((d) => !cancelado && setData(d))
      .finally(() => !cancelado && setLoading(false));
    return () => {
      cancelado = true;
    };
  }, [params]);

  return (
    <section className="card overflow-x-auto p-0">
      <div className="px-4 pt-4 flex items-center justify-between">
        <h3 className="font-semibold text-slate-900">Listado de reservas</h3>
        <select
          value={estado}
          onChange={(e) => setEstado(e.target.value)}
          className="input-field max-w-xs"
        >
          <option value="">Todos los estados</option>
          <option value="CONFIRMADA">Confirmada</option>
          <option value="COMPLETADA">Completada</option>
          <option value="CANCELADA">Cancelada</option>
          <option value="PENDIENTE_PAGO">Pendiente de pago</option>
        </select>
      </div>
      <table className="min-w-full text-sm mt-3">
        <thead className="bg-slate-50 text-slate-600">
          <tr>
            <th className="text-left font-semibold px-4 py-3">Código</th>
            <th className="text-left font-semibold px-4 py-3">Usuario</th>
            <th className="text-left font-semibold px-4 py-3">Cancha</th>
            <th className="text-left font-semibold px-4 py-3">Fecha · Horario</th>
            <th className="text-right font-semibold px-4 py-3">Tarifa</th>
            <th className="text-left font-semibold px-4 py-3">Estado</th>
          </tr>
        </thead>
        <tbody>
          {loading && (
            <tr>
              <td colSpan={6} className="px-4 py-8 text-center text-slate-500">
                Cargando…
              </td>
            </tr>
          )}
          {!loading &&
            data?.reservas.map((r) => (
              <tr key={r.id} className="border-t border-slate-100">
                <td className="px-4 py-3 font-mono text-xs">{r.codigo}</td>
                <td className="px-4 py-3">
                  {r.usuario.nombre}
                  <div className="text-xs text-slate-500">{r.usuario.correo}</div>
                </td>
                <td className="px-4 py-3">
                  {r.cancha.nombre}
                  <div className="text-xs text-slate-500">{formatDeporte(r.cancha.deporte)}</div>
                </td>
                <td className="px-4 py-3">
                  {formatFechaISO(r.fecha)}
                  <div className="text-xs text-slate-500">
                    {formatRango(r.horaInicio, r.horaFin)}
                  </div>
                </td>
                <td className="px-4 py-3 text-right font-medium">{formatCOP(r.tarifa)}</td>
                <td className="px-4 py-3">
                  <span className="text-xs px-2 py-0.5 rounded bg-slate-100 text-slate-700">
                    {r.estado}
                  </span>
                </td>
              </tr>
            ))}
          {!loading && data?.reservas.length === 0 && (
            <tr>
              <td colSpan={6} className="px-4 py-8 text-center text-slate-500">
                Sin resultados.
              </td>
            </tr>
          )}
        </tbody>
      </table>
      {data && data.pages > 1 && (
        <div className="flex items-center justify-between px-4 py-3 text-sm text-slate-600 border-t border-slate-100">
          <span>
            Página {data.page} de {data.pages} · {data.total} reservas
          </span>
          <div className="flex gap-2">
            <button
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              disabled={page <= 1}
              className="btn-secondary text-xs disabled:opacity-40"
            >
              ← Anterior
            </button>
            <button
              onClick={() => setPage((p) => Math.min(data.pages, p + 1))}
              disabled={page >= data.pages}
              className="btn-secondary text-xs disabled:opacity-40"
            >
              Siguiente →
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
