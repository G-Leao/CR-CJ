import { Navigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext.jsx';

export default function ProtectedRoute({ children, adminOnly = false }) {
  const { usuario, carregando } = useAuth();
  if (carregando) {
    return <main className="grid min-h-screen place-items-center"><span className="spinner" aria-label="Carregando" /></main>;
  }
  if (!usuario) return <Navigate to="/login" replace />;
  if (adminOnly && usuario.perfil !== 'ADMIN') return <Navigate to="/" replace />;
  return children;
}
