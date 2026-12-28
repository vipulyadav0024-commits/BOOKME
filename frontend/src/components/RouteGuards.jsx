import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Spinner } from './ui';

export function FullScreenLoader() {
  return (
    <div className="grid min-h-screen place-items-center bg-canvas">
      <Spinner className="h-8 w-8" />
    </div>
  );
}

export function ProtectedRoute() {
  const { user, loading } = useAuth();
  const location = useLocation();

  if (loading) return <FullScreenLoader />;
  if (!user) return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  return <Outlet />;
}

/** Keeps signed-in users away from the login / register screens. */
export function GuestRoute() {
  const { user, loading } = useAuth();
  if (loading) return <FullScreenLoader />;
  if (user) return <Navigate to="/app" replace />;
  return <Outlet />;
}

export function AdminRoute() {
  if (!localStorage.getItem('adminToken')) return <Navigate to="/admin/login" replace />;
  return <Outlet />;
}
