import { Fragment } from 'react';
import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '../../features/auth/AuthProvider';
import { LoadingState } from '../../shared/ui/LoadingState.jsx';
import { AppShell } from './AppShell.jsx';
/**
 * Shared layout for `/`, private pages and unknown routes. With a session the app shell
 * stays mounted while navigating; without one each child decides (public page or login).
 */
export function SessionLayout() {
  const { user, status } = useAuth();
  const location = useLocation();
  if (status === 'checking') return <LoadingState label="Restaurando tu sesión…" fullPage />;
  if (!user) return <Outlet />;
  if (!user.registered)
    return (
      <Navigate
        to="/registro"
        replace
        state={{ from: `${location.pathname}${location.search}${location.hash}` }}
      />
    );
  return (
    <Fragment key={user.userId}>
      <AppShell />
    </Fragment>
  );
}
