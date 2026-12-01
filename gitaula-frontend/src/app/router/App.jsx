import { lazy, Suspense } from 'react';
import { LoadingState } from '../../shared/ui/LoadingState.jsx';
import { Route, Routes } from 'react-router-dom';
import { RequireSession } from '../../features/auth/RequireSession.jsx';
import { SessionLayout } from '../layout/SessionLayout.jsx';
const LoginPage = lazy(() =>
  import('../../features/auth/LoginPage.jsx').then((module) => ({ default: module.LoginPage })),
);
const RegisterPage = lazy(() =>
  import('../../features/auth/RegisterPage.jsx').then((module) => ({
    default: module.RegisterPage,
  })),
);
const AuthCallbackPage = lazy(() =>
  import('../../features/auth/AuthCallbackPage.jsx').then((module) => ({
    default: module.AuthCallbackPage,
  })),
);
const HomePage = lazy(() =>
  import('../../features/home/HomePage.jsx').then((module) => ({
    default: module.HomePage,
  })),
);
const CommissionsPage = lazy(() =>
  import('../../features/commissions/CommissionsPage.jsx').then((module) => ({
    default: module.CommissionsPage,
  })),
);
const CommissionCreatePage = lazy(() =>
  import('../../features/commissions/CommissionCreatePage.jsx').then((module) => ({
    default: module.CommissionCreatePage,
  })),
);
const CommissionDetailPage = lazy(() =>
  import('../../features/commissions/CommissionDetailPage.jsx').then((module) => ({
    default: module.CommissionDetailPage,
  })),
);
const ProjectCreatePage = lazy(() =>
  import('../../features/projects/ProjectCreatePage.jsx').then((module) => ({
    default: module.ProjectCreatePage,
  })),
);
const ProjectsPage = lazy(() =>
  import('../../features/projects/ProjectsPage.jsx').then((module) => ({
    default: module.ProjectsPage,
  })),
);
const DeliveriesPage = lazy(() =>
  import('../../features/deliveries/DeliveriesPage.jsx').then((module) => ({
    default: module.DeliveriesPage,
  })),
);
const ProjectDetailPage = lazy(() =>
  import('../../features/projects/ProjectDetailPage.jsx').then((module) => ({
    default: module.ProjectDetailPage,
  })),
);
const TeamDetailPage = lazy(() =>
  import('../../features/teams/TeamDetailPage.jsx').then((module) => ({
    default: module.TeamDetailPage,
  })),
);
const TeamDeliveriesPage = lazy(() =>
  import('../../features/teams/TeamDeliveriesPage.jsx').then((module) => ({
    default: module.TeamDeliveriesPage,
  })),
);
const DeliveryDetailPage = lazy(() =>
  import('../../features/deliveries/DeliveryDetailPage.jsx').then((module) => ({
    default: module.DeliveryDetailPage,
  })),
);
const GithubDebugPage = lazy(() =>
  import('../../features/github/GithubDebugPage.jsx').then((module) => ({
    default: module.GithubDebugPage,
  })),
);
const NotFoundPage = lazy(() =>
  import('./NotFoundPage.jsx').then((module) => ({ default: module.NotFoundPage })),
);
const NotificationsPage = lazy(() =>
  import('../../features/notifications/NotificationsPage.jsx').then((module) => ({
    default: module.NotificationsPage,
  })),
);
const page = (Page) => (
  <Suspense fallback={<LoadingState />}>
    <Page />
  </Suspense>
);
export default function App() {
  return (
    <Routes>
      <Route path="/login" element={page(LoginPage)} />
      <Route path="/auth/callback" element={page(AuthCallbackPage)} />
      <Route path="/registro" element={page(RegisterPage)} />
      <Route element={<SessionLayout />}>
        <Route index element={page(HomePage)} />
        <Route element={<RequireSession />}>
          <Route path="comisiones" element={page(CommissionsPage)} />
          <Route path="comisiones/nueva" element={page(CommissionCreatePage)} />
          <Route path="comisiones/:commissionId" element={page(CommissionDetailPage)} />
          <Route path="comisiones/:commissionId/tps/nuevo" element={page(ProjectCreatePage)} />
          <Route path="tps" element={page(ProjectsPage)} />
          <Route path="entregas" element={page(DeliveriesPage)} />
          <Route path="tps/:projectId" element={page(ProjectDetailPage)} />
          <Route path="equipos/:teamId" element={page(TeamDetailPage)} />
          <Route path="equipos/:teamId/entregas" element={page(TeamDeliveriesPage)} />
          <Route path="equipos/:teamId/entregas/:deliveryId" element={page(DeliveryDetailPage)} />
          <Route path="entregas/:deliveryId" element={page(DeliveryDetailPage)} />
          <Route path="notificaciones" element={page(NotificationsPage)} />
          <Route path="debug/github" element={page(GithubDebugPage)} />
        </Route>
        <Route path="*" element={page(NotFoundPage)} />
      </Route>
    </Routes>
  );
}
