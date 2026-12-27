import { Navigate, Outlet, useLocation, type Location } from 'react-router-dom';
import { useSession } from '../features/auth/hooks';
import { useAppSelector } from './store';

export function ProtectedRoute() {
  const signedIn = useAppSelector((state) => state.auth.status === 'signedIn');
  const location = useLocation();
  return signedIn ? <Outlet /> : <Navigate to="/login" replace state={{ from: location }} />;
}

export function GuestRoute() {
  const signedIn = useAppSelector((state) => state.auth.status === 'signedIn');
  const from = (useLocation().state as { from?: Location } | null)?.from;
  return signedIn ? <Navigate to={from ?? '/'} replace /> : <Outlet />;
}

export function RequirePermission({ permission }: { permission: string }) {
  const { activeOrganization } = useSession();
  return activeOrganization?.permissions.includes(permission) ? <Outlet /> : <Navigate to="/" replace />;
}
