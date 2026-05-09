/**
 * UC-02 — Pantalla de inicio de sesión.
 */
import { FormEvent, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuthStore } from '../store/authStore';
import { getErrorMessage } from '../lib/api';

export default function LoginPage() {
  const login = useAuthStore((s) => s.login);
  const loading = useAuthStore((s) => s.loading);
  const navigate = useNavigate();

  const [correo, setCorreo] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    try {
      await login(correo, password);
      navigate('/');
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  return (
    <div className="flex justify-center mt-10">
      <div className="w-full max-w-md card">
        <h1 className="text-2xl font-bold text-slate-900 mb-1">Bienvenido de vuelta</h1>
        <p className="text-sm text-slate-600 mb-6">
          Ingresa a tu cuenta para reservar canchas.
        </p>

        <form onSubmit={onSubmit} className="space-y-4">
          <div>
            <label className="label" htmlFor="correo">
              Correo electrónico
            </label>
            <input
              id="correo"
              type="email"
              autoComplete="email"
              required
              value={correo}
              onChange={(e) => setCorreo(e.target.value)}
              className="input-field mt-1"
              placeholder="tu@correo.com"
            />
          </div>

          <div>
            <label className="label" htmlFor="password">
              Contraseña
            </label>
            <input
              id="password"
              type="password"
              autoComplete="current-password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="input-field mt-1"
              placeholder="••••••••"
            />
          </div>

          {error && (
            <div className="rounded-lg bg-red-50 border border-red-200 px-3 py-2 text-sm text-red-700">
              {error}
            </div>
          )}

          <button type="submit" disabled={loading} className="btn-primary w-full">
            {loading ? 'Ingresando…' : 'Iniciar sesión'}
          </button>
        </form>

        <div className="mt-6 text-sm text-slate-600 flex justify-between">
          <Link to="/register" className="text-brand-700 hover:underline font-medium">
            Crear una cuenta
          </Link>
          <span className="text-slate-400">¿Olvidaste tu contraseña?</span>
        </div>

        <div className="mt-6 rounded-lg bg-slate-50 px-3 py-2 text-xs text-slate-500">
          <strong>Credenciales de prueba:</strong>
          <br />Admin: admin@canchaya.co / Admin1234*
          <br />Usuario: juan@correo.co / Usuario1234*
        </div>
      </div>
    </div>
  );
}
