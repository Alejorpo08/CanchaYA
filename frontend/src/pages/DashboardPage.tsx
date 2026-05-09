/**
 * Dashboard — punto de entrada tras login.
 * Muestra accesos rápidos según el rol del usuario.
 */
import { Link } from 'react-router-dom';
import { useAuthStore } from '../store/authStore';

export default function DashboardPage() {
  const usuario = useAuthStore((s) => s.usuario)!;
  const esAdmin = usuario.rol === 'ADMINISTRADOR';

  return (
    <div className="space-y-8">
      <section className="card">
        <h1 className="text-2xl font-bold text-slate-900">
          Hola, {usuario.nombre.split(' ')[0]} 👋
        </h1>
        <p className="text-slate-600 mt-1">
          {esAdmin
            ? 'Panel de administración de SportField. Gestiona canchas, reservas y reportes.'
            : 'Reserva canchas deportivas en pocos clics. Disponibilidad en tiempo real.'}
        </p>
      </section>

      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <CardLink
          to="/disponibilidad"
          title="Reservar cancha"
          desc="Consulta disponibilidad por deporte y horario."
          ref="UC-03 / UC-04"
        />
        <CardLink
          to="/mis-reservas"
          title="Mis reservas"
          desc="Reservas activas, historial y cancelaciones."
          ref="UC-05"
        />
        {esAdmin && (
          <>
            <CardLink
              to="/admin/canchas"
              title="Gestionar canchas"
              desc="Crear, modificar y deshabilitar canchas."
              ref="UC-06"
            />
            <CardLink
              to="/admin/reportes"
              title="Reportes"
              desc="Ocupación, ingresos y reservas con filtros."
              ref="FRQ-10"
            />
          </>
        )}
      </section>

      <section className="card bg-emerald-50 border border-emerald-200">
        <h3 className="font-semibold text-emerald-900">Estado del proyecto</h3>
        <p className="text-sm text-emerald-800 mt-1">
          Hitos 1–4 entregados: autenticación, disponibilidad, reservas, gestión de canchas,
          notificaciones por correo (FRQ-07), recordatorios automáticos 24h y reportes de
          ocupación/ingresos (FRQ-10). Pendiente: integración real con pasarela de pago.
        </p>
      </section>
    </div>
  );
}

interface CardProps {
  to: string;
  title: string;
  desc: string;
  ref: string;
  disabled?: boolean;
}

function CardLink({ to, title, desc, ref: refSrs, disabled }: CardProps) {
  const inner = (
    <div
      className={`card transition-all h-full ${
        disabled ? 'opacity-60 cursor-not-allowed' : 'hover:shadow-md hover:ring-brand-300'
      }`}
    >
      <div className="flex items-start justify-between">
        <h3 className="font-semibold text-slate-900">{title}</h3>
        <span className="text-[10px] uppercase tracking-wide text-slate-500 bg-slate-100 px-2 py-0.5 rounded">
          {refSrs}
        </span>
      </div>
      <p className="text-sm text-slate-600 mt-2">{desc}</p>
      {disabled && (
        <p className="text-xs text-amber-700 mt-3 font-medium">Próximamente</p>
      )}
    </div>
  );
  return disabled ? inner : <Link to={to}>{inner}</Link>;
}
