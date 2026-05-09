/**
 * UC-01 — Pantalla de registro.
 *
 * Valida en tiempo real los criterios de contraseña del SRS:
 *   ≥8 caracteres, 1 mayúscula, 1 número, 1 carácter especial.
 */
import { FormEvent, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuthStore } from '../store/authStore';
import { getErrorMessage } from '../lib/api';

interface PasswordChecks {
  long: boolean;
  upper: boolean;
  number: boolean;
  special: boolean;
}

function evaluarPassword(p: string): PasswordChecks {
  return {
    long: p.length >= 8,
    upper: /[A-Z]/.test(p),
    number: /\d/.test(p),
    special: /[!@#$%^&*()_\-+=[\]{};':"\\|,.<>/?]/.test(p),
  };
}

export default function RegisterPage() {
  const register = useAuthStore((s) => s.register);
  const loading = useAuthStore((s) => s.loading);
  const navigate = useNavigate();

  const [form, setForm] = useState({
    nombre: '',
    correo: '',
    telefono: '',
    password: '',
  });
  const [error, setError] = useState<string | null>(null);

  const checks = useMemo(() => evaluarPassword(form.password), [form.password]);
  const isPasswordValid = Object.values(checks).every(Boolean);

  const onChange = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setForm({ ...form, [k]: e.target.value });

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!isPasswordValid) {
      setError('La contraseña no cumple con los criterios de seguridad.');
      return;
    }
    try {
      await register(form);
      navigate('/');
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  return (
    <div className="flex justify-center mt-10">
      <div className="w-full max-w-lg card">
        <h1 className="text-2xl font-bold text-slate-900 mb-1">Crear cuenta</h1>
        <p className="text-sm text-slate-600 mb-6">
          Regístrate para empezar a reservar canchas en SportField.
        </p>

        <form onSubmit={onSubmit} className="space-y-4">
          <div>
            <label className="label">Nombre completo</label>
            <input
              type="text"
              required
              value={form.nombre}
              onChange={onChange('nombre')}
              className="input-field mt-1"
              placeholder="Juan Pérez"
            />
          </div>
          <div>
            <label className="label">Correo electrónico</label>
            <input
              type="email"
              required
              value={form.correo}
              onChange={onChange('correo')}
              className="input-field mt-1"
              placeholder="tu@correo.com"
            />
          </div>
          <div>
            <label className="label">Teléfono</label>
            <input
              type="tel"
              required
              value={form.telefono}
              onChange={onChange('telefono')}
              className="input-field mt-1"
              placeholder="+57 300 555 0001"
            />
          </div>
          <div>
            <label className="label">Contraseña</label>
            <input
              type="password"
              required
              value={form.password}
              onChange={onChange('password')}
              className="input-field mt-1"
            />
            <ul className="mt-2 grid grid-cols-2 gap-1 text-xs">
              <Check ok={checks.long} text="Al menos 8 caracteres" />
              <Check ok={checks.upper} text="Una mayúscula" />
              <Check ok={checks.number} text="Un número" />
              <Check ok={checks.special} text="Un carácter especial" />
            </ul>
          </div>

          {error && (
            <div className="rounded-lg bg-red-50 border border-red-200 px-3 py-2 text-sm text-red-700">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={loading || !isPasswordValid}
            className="btn-primary w-full"
          >
            {loading ? 'Creando cuenta…' : 'Crear cuenta'}
          </button>
        </form>

        <p className="mt-6 text-sm text-slate-600 text-center">
          ¿Ya tienes cuenta?{' '}
          <Link to="/login" className="text-brand-700 hover:underline font-medium">
            Inicia sesión
          </Link>
        </p>
      </div>
    </div>
  );
}

function Check({ ok, text }: { ok: boolean; text: string }) {
  return (
    <li className={`flex items-center gap-1 ${ok ? 'text-brand-700' : 'text-slate-400'}`}>
      <span className="font-bold">{ok ? '✓' : '○'}</span> {text}
    </li>
  );
}
