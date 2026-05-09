import { Navigate, useLocation } from 'react-router-dom';
import { useAuthStore } from '../store/authStore';

interface Props {
  children: React.ReactNode;
  requireRole?: 'ADMINISTRADOR';
}

export default function ProtectedRoute({ children, requireRole }: Props) {
  const usuario = useAuthStore((s) => s.usuario);
  const location = useLocation();

  if (!usuario) {
    return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  }
  if (requireRole && usuario.rol !== requireRole) {
    return <Navigate to="/" replace />;
  }
  return <>{children}</>;
}
