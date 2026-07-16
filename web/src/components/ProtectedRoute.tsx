import { Navigate } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext';
import type { Role } from '../lib/types';
import { Spinner } from './ui';

/** Gate children behind authentication and (optionally) a specific role. */
export function ProtectedRoute({ role, children }: { role: Role; children: React.ReactNode }) {
  const { me, loading } = useAuth();
  if (loading) return <Spinner />;
  if (!me) return <Navigate to="/login" replace />;
  if (me.role !== role) {
    // Logged in as the wrong role — send to that role's home.
    return <Navigate to={me.role === 'ADMIN' ? '/' : '/portal'} replace />;
  }
  return <>{children}</>;
}
