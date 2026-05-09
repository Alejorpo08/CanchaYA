import { Link, Outlet, useNavigate } from 'react-router-dom';
import { useAuthStore } from '../store/authStore';

export default function Layout() {
  const usuario = useAuthStore((s) => s.usuario);
  const logout = useAuthStore((s) => s.logout);
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <div className="min-h-full">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto max-w-6xl px-4 py-4 flex items-center justify-between">
          <Link to="/" className="flex items-center gap-2">
            <span className="inline-flex h-9 w-9 items-center justify-center rounded-lg bg-brand-600 text-white font-bold">
              CY
            </span>
            <span className="font-semibold text-slate-900">CanchaYa</span>
          </Link>
          {usuario && (
            <div className="flex items-center gap-3">
              <span className="hidden sm:block text-sm text-slate-600">
                Hola, <strong>{usuario.nombre}</strong>
                <span className="ml-2 text-xs uppercase tracking-wide text-brand-700 bg-brand-50 px-2 py-0.5 rounded">
                  {usuario.rol}
                </span>
              </span>
              <button onClick={handleLogout} className="btn-secondary">
                Cerrar sesión
              </button>
            </div>
          )}
        </div>
      </header>
      <main className="mx-auto max-w-6xl px-4 py-8">
        <Outlet />
      </main>
      <footer className="border-t border-slate-200 bg-white">
        <div className="mx-auto max-w-6xl px-4 py-4 text-xs text-slate-500 flex justify-between">
          <span>© 2026 SportField S.A.S. — CanchaYa</span>
          <span>v0.1.0</span>
        </div>
      </footer>
    </div>
  );
}
