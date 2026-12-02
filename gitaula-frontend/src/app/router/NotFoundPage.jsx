import { useAuth } from '../../features/auth/AuthProvider';
import { NotFoundContent } from '../../shared/ui/NotFoundContent.jsx';
import { PublicLayout } from '../layout/PublicLayout.jsx';
/** Unknown route: inside the app shell with a session, public layout otherwise. */
export function NotFoundPage() {
  const { user } = useAuth();
  if (user) return <NotFoundContent />;
  return (
    <PublicLayout>
      <NotFoundContent />
    </PublicLayout>
  );
}
