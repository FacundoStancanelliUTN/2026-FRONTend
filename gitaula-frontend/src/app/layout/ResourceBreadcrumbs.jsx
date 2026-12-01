import { useWorkView } from '../../features/work-view/WorkViewProvider';
import { Alert, Box, Breadcrumbs, Button, Link as MuiLink, Stack, Typography } from '@mui/material';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import { Link, useLocation, useMatch } from 'react-router-dom';
import { useProject } from '../../features/projects/hooks.js';
import { useCommission } from '../../features/commissions/hooks.js';
import { useTeam } from '../../features/teams/hooks.js';
import { useDelivery } from '../../features/deliveries/hooks.js';
const accessibleData = (query) =>
  [403, 404].includes(query.error?.status) ? undefined : query.data;
export function ResourceBreadcrumbs() {
  const view = useWorkView();
  const { pathname } = useLocation();
  const commissionMatch = useMatch('/comisiones/:commissionId/*');
  const createProject = useMatch('/comisiones/:commissionId/tps/nuevo');
  const projectMatch = useMatch('/tps/:projectId');
  const teamMatch = useMatch('/equipos/:teamId');
  const teamDeliveriesMatch = useMatch('/equipos/:teamId/entregas');
  const nestedDeliveryMatch = useMatch('/equipos/:teamId/entregas/:deliveryId');
  const directDeliveryMatch = useMatch('/entregas/:deliveryId');
  const deliveryMatch = nestedDeliveryMatch ?? directDeliveryMatch;
  const deliveryData = accessibleData(useDelivery(deliveryMatch?.params.deliveryId));
  const delivery =
    nestedDeliveryMatch &&
    deliveryData &&
    Number(nestedDeliveryMatch.params.teamId) !== deliveryData.teamId
      ? undefined
      : deliveryData;
  const team = accessibleData(
    useTeam(
      teamMatch?.params.teamId ??
        teamDeliveriesMatch?.params.teamId ??
        nestedDeliveryMatch?.params.teamId ??
        delivery?.teamId,
    ),
  );
  const project = accessibleData(
    useProject(projectMatch?.params.projectId ?? delivery?.projectId ?? team?.projectId),
  );
  const commissionId =
    commissionMatch?.params.commissionId === 'nueva'
      ? undefined
      : (commissionMatch?.params.commissionId ??
        project?.commissionId ??
        delivery?.commissionId ??
        team?.commissionId);
  const commission = accessibleData(useCommission(commissionId));
  if (pathname === '/') return null;
  const items = [{ to: '/', name: 'Inicio' }];
  let back = { to: '/', name: 'Volver a Inicio' };
  if (commissionMatch || pathname === '/comisiones')
    items.push({ to: '/comisiones', name: 'Comisiones' });
  else if (deliveryMatch || teamDeliveriesMatch || pathname === '/entregas')
    items.push({ to: '/entregas', name: 'Entregas y evaluaciones' });
  else if (projectMatch || teamMatch || pathname === '/tps')
    items.push({ to: '/tps', name: 'Trabajos prácticos' });
  if (commission)
    items.push({
      to: `/comisiones/${commissionId}`,
      name: `${commission.subjectName} · ${commission.commissionName}`,
    });
  if (project) items.push({ to: `/tps/${project.projectId}`, name: project.projectName });
  if (team) items.push({ to: `/equipos/${team.teamId}`, name: team.teamName });
  if (team && (teamDeliveriesMatch || deliveryMatch))
    items.push({ to: `/equipos/${team.teamId}/entregas`, name: 'Entregas' });
  if (deliveryMatch) items.push({ name: delivery?.assignmentTitle ?? 'Entrega' });
  if (createProject) items.push({ name: 'Crear trabajo práctico' });
  if (pathname === '/comisiones/nueva') items.push({ name: 'Crear comisión' });
  if (pathname === '/notificaciones') items.push({ name: 'Notificaciones' });
  if (pathname === '/debug/github') items.push({ name: 'Diagnóstico de GitHub' });
  if (deliveryMatch)
    back = team
      ? { to: `/equipos/${team.teamId}/entregas`, name: 'Volver a las entregas del equipo' }
      : { to: '/entregas', name: 'Volver a entregas y evaluaciones' };
  else if (teamDeliveriesMatch)
    back = { to: `/equipos/${teamDeliveriesMatch.params.teamId}`, name: 'Volver al equipo' };
  else if (teamMatch)
    back = project
      ? { to: `/tps/${project.projectId}?seccion=equipos`, name: 'Volver a los equipos del TP' }
      : { to: '/tps', name: 'Volver a trabajos prácticos' };
  else if (projectMatch || createProject)
    back = commission
      ? { to: `/comisiones/${commissionId}`, name: 'Volver a los TPs de la comisión' }
      : { to: '/tps', name: 'Volver a trabajos prácticos' };
  else if (commissionMatch) back = { to: '/comisiones', name: 'Volver a mis comisiones' };
  return (
    <Stack spacing={1.5} sx={{ mb: 3 }}>
      <Box>
        <Button component={Link} to={back.to} size="small" startIcon={<ArrowBackIcon />}>
          {back.name}
        </Button>
      </Box>
      <Breadcrumbs
        aria-label="Ubicación"
        sx={{ '& .MuiBreadcrumbs-li': { overflowWrap: 'anywhere' } }}
      >
        {items.map((item, index) =>
          index === items.length - 1 ? (
            <Typography key={item.name} variant="body2" fontWeight={600} aria-current="page">
              {item.name}
            </Typography>
          ) : (
            <MuiLink component={Link} key={item.to} to={item.to} underline="hover" variant="body2">
              {item.name}
            </MuiLink>
          ),
        )}
      </Breadcrumbs>
      {commission && view && commission.role !== view.role && (
        <Alert severity="info">
          En esta comisión participás como {commission.role === 'TEACHER' ? 'docente' : 'alumno'}.
          Las acciones disponibles corresponden a ese rol.
        </Alert>
      )}
    </Stack>
  );
}
