/**
 * UC-06 — Gestión de canchas (FRQ-08).
 * Tabla de canchas con acciones (modificar / habilitar / deshabilitar)
 * y modal para agregar nueva cancha.
 */
import { FormEvent, useEffect, useState } from 'react';
import { canchasApi } from '../../lib/reservasApi';
import type { Cancha, Deporte } from '../../types';
import { formatCOP, formatDeporte } from '../../lib/format';
import { getErrorMessage } from '../../lib/api';

const DEPORTES: Deporte[] = ['FUTBOL', 'BALONCESTO', 'TENIS', 'VOLEIBOL'];

interface FormState {
  id?: string;
  nombre: string;
  deporte: Deporte;
  capacidad: string;
  tarifaHora: string;
  descripcion: string;
}

const formInicial: FormState = {
  nombre: '',
  deporte: 'FUTBOL',
  capacidad: '10',
  tarifaHora: '50000',
  descripcion: '',
};

export default function GestionCanchasPage() {
  const [canchas, setCanchas] = useState<Cancha[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState<FormState>(formInicial);
  const [submitting, setSubmitting] = useState(false);

  const cargar = async () => {
    setLoading(true);
    try {
      const data = await canchasApi.list();
      setCanchas(data);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    cargar();
  }, []);

  const onChange = (k: keyof FormState) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) =>
    setForm({ ...form, [k]: e.target.value });

  const abrirNueva = () => {
    setForm(formInicial);
    setShowModal(true);
    setError(null);
  };

  const abrirEditar = (c: Cancha) => {
    setForm({
      id: c.id,
      nombre: c.nombre,
      deporte: c.deporte,
      capacidad: String(c.capacidad),
      tarifaHora: String(c.tarifaHora),
      descripcion: c.descripcion ?? '',
    });
    setShowModal(true);
    setError(null);
  };

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      if (form.id) {
        await canchasApi.update(form.id, {
          nombre: form.nombre,
          capacidad: Number(form.capacidad),
          tarifaHora: Number(form.tarifaHora),
          descripcion: form.descripcion || undefined,
        });
        setFeedback(`Cancha "${form.nombre}" actualizada.`);
      } else {
        await canchasApi.create({
          nombre: form.nombre,
          deporte: form.deporte,
          capacidad: Number(form.capacidad),
          tarifaHora: Number(form.tarifaHora),
          descripcion: form.descripcion || undefined,
        });
        setFeedback(`Cancha "${form.nombre}" creada con éxito.`);
      }
      setShowModal(false);
      await cargar();
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  const toggleEstado = async (c: Cancha) => {
    setError(null);
    try {
      if (c.estado === 'HABILITADA') {
        await canchasApi.deshabilitar(c.id);
        setFeedback(`Cancha "${c.nombre}" deshabilitada.`);
      } else {
        await canchasApi.habilitar(c.id);
        setFeedback(`Cancha "${c.nombre}" habilitada.`);
      }
      await cargar();
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  // Estadísticas resumen
  const total = canchas.length;
  const habilitadas = canchas.filter((c) => c.estado === 'HABILITADA').length;
  const tarifaProm =
    total > 0
      ? Math.round(
          canchas.reduce((acc, c) => acc + Number(c.tarifaHora), 0) / total
        )
      : 0;

  return (
    <div className="space-y-6">
      <header className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Gestión de canchas</h1>
          <p className="text-sm text-slate-600 mt-1">
            Crea, modifica y administra las canchas del complejo.
          </p>
        </div>
        <button onClick={abrirNueva} className="btn-primary">
          + Agregar cancha
        </button>
      </header>

      <section className="grid gap-3 sm:grid-cols-3">
        <Stat label="Total canchas" value={String(total)} />
        <Stat label="Habilitadas" value={`${habilitadas} / ${total}`} />
        <Stat label="Tarifa promedio" value={formatCOP(tarifaProm)} />
      </section>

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

      <section className="card overflow-x-auto p-0">
        {loading ? (
          <div className="p-8 text-center text-sm text-slate-500">Cargando…</div>
        ) : (
          <table className="min-w-full text-sm">
            <thead className="bg-slate-50 text-slate-600">
              <tr>
                <th className="text-left font-semibold px-4 py-3">Nombre</th>
                <th className="text-left font-semibold px-4 py-3">Deporte</th>
                <th className="text-left font-semibold px-4 py-3">Capacidad</th>
                <th className="text-left font-semibold px-4 py-3">Tarifa/h</th>
                <th className="text-left font-semibold px-4 py-3">Estado</th>
                <th className="text-right font-semibold px-4 py-3">Acciones</th>
              </tr>
            </thead>
            <tbody>
              {canchas.map((c) => (
                <tr key={c.id} className="border-t border-slate-100 hover:bg-slate-50">
                  <td className="px-4 py-3 font-medium text-slate-900">{c.nombre}</td>
                  <td className="px-4 py-3">{formatDeporte(c.deporte)}</td>
                  <td className="px-4 py-3">{c.capacidad}</td>
                  <td className="px-4 py-3">{formatCOP(c.tarifaHora)}</td>
                  <td className="px-4 py-3">
                    <span
                      className={`text-[10px] uppercase tracking-wide px-2 py-0.5 rounded ring-1 ring-inset ${
                        c.estado === 'HABILITADA'
                          ? 'bg-emerald-50 text-emerald-700 ring-emerald-200'
                          : 'bg-slate-100 text-slate-600 ring-slate-200'
                      }`}
                    >
                      {c.estado}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right space-x-2">
                    <button
                      onClick={() => abrirEditar(c)}
                      className="text-brand-700 hover:underline"
                    >
                      Modificar
                    </button>
                    <button
                      onClick={() => toggleEstado(c)}
                      className={
                        c.estado === 'HABILITADA'
                          ? 'text-red-600 hover:underline'
                          : 'text-emerald-700 hover:underline'
                      }
                    >
                      {c.estado === 'HABILITADA' ? 'Deshabilitar' : 'Habilitar'}
                    </button>
                  </td>
                </tr>
              ))}
              {canchas.length === 0 && (
                <tr>
                  <td colSpan={6} className="px-4 py-8 text-center text-slate-500">
                    No hay canchas registradas.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        )}
      </section>

      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 px-4">
          <div className="bg-white rounded-xl shadow-xl max-w-lg w-full p-6">
            <h3 className="font-semibold text-slate-900 text-lg mb-4">
              {form.id ? 'Modificar cancha' : 'Nueva cancha'}
            </h3>
            <form onSubmit={onSubmit} className="space-y-3">
              <div>
                <label className="label">Nombre</label>
                <input
                  type="text"
                  required
                  value={form.nombre}
                  onChange={onChange('nombre')}
                  className="input-field mt-1"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="label">Deporte</label>
                  <select
                    value={form.deporte}
                    onChange={onChange('deporte')}
                    className="input-field mt-1"
                    disabled={Boolean(form.id)}
                  >
                    {DEPORTES.map((d) => (
                      <option key={d} value={d}>
                        {formatDeporte(d)}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="label">Capacidad</label>
                  <input
                    type="number"
                    min={1}
                    required
                    value={form.capacidad}
                    onChange={onChange('capacidad')}
                    className="input-field mt-1"
                  />
                </div>
              </div>
              <div>
                <label className="label">Tarifa/hora (COP)</label>
                <input
                  type="number"
                  min={0}
                  required
                  value={form.tarifaHora}
                  onChange={onChange('tarifaHora')}
                  className="input-field mt-1"
                />
              </div>
              <div>
                <label className="label">Descripción</label>
                <textarea
                  rows={2}
                  value={form.descripcion}
                  onChange={onChange('descripcion')}
                  className="input-field mt-1"
                />
              </div>
              {error && (
                <div className="rounded-lg bg-red-50 border border-red-200 px-3 py-2 text-sm text-red-700">
                  {error}
                </div>
              )}
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="btn-secondary"
                  disabled={submitting}
                >
                  Cancelar
                </button>
                <button type="submit" className="btn-primary" disabled={submitting}>
                  {submitting ? 'Guardando…' : 'Guardar'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="card">
      <p className="text-xs uppercase tracking-wide text-slate-500">{label}</p>
      <p className="text-2xl font-bold text-slate-900 mt-1">{value}</p>
    </div>
  );
}
