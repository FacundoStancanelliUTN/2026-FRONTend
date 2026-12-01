import { Fragment } from 'react';
import { Outlet } from 'react-router-dom';
import { useAuth } from '../../features/auth/AuthProvider';
import { LoadingState } from '../../shared/ui/LoadingState.jsx';
import { AppShell } from './AppShell.jsx';
/**
 * Shared layout for `/`, private pages and unknown routes. With a session the app shell
 * stays mounted while navigating; without one each child decides (public page or login).
 */
export function SessionLayout() {
  const { user, status } = useAuth();
  if (status === 'checking') return <LoadingState label="Restaurando tu sesión…" fullPage />;
  if (!user) return <Outlet />;
  return (
    <Fragment key={user.userId}>
      <AppShell />
    </Fragment>
  );
}
