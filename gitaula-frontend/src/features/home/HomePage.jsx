import { useAuth } from '../auth/AuthProvider';
import { DashboardPage } from '../dashboard/DashboardPage.jsx';
import { LandingPage } from './LandingPage.jsx';
/** `/`: public landing without a session, dashboard with one. */
export function HomePage() {
  const { user } = useAuth();
  return user ? <DashboardPage /> : <LandingPage />;
}
