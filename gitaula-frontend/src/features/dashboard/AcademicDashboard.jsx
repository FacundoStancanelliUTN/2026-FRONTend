import { useWorkView } from '../work-view/WorkViewProvider';
import { useAcademicOverview } from './hooks.js';
import { Link } from 'react-router-dom';
import { Button, List, ListItem, ListItemText, Paper, Stack, Typography } from '@mui/material';
import { calendarDate } from '../../shared/lib/domain';
import { StatusBadge } from '../../shared/ui/StatusBadge.jsx';
import { LoadingState } from '../../shared/ui/LoadingState.jsx';
import { ErrorState } from '../../shared/ui/ErrorState.jsx';
export function AcademicDashboard() {
  const { role } = useWorkView();
  const isTeacher = role === 'TEACHER';
  const overview = useAcademicOverview();
  if (overview.isPending) return <LoadingState />;
  if (overview.isError) return <ErrorState error={overview.error} retry={overview.refetch} />;
  const data = overview.data;
  const pending = data.deliveries.filter((d) => d.status !== 'APPROVED');
  return (
    <Stack spacing={3}>
      <Stack
        direction={{ xs: 'column', sm: 'row' }}
        sx={{ gap: 1, alignItems: 'center', justifyContent: 'space-between' }}
      >
        <Typography variant="h2">
          {isTeacher
            ? 'Trabajos prácticos de tus comisiones'
            : 'Mis trabajos prácticos y vencimientos'}
        </Typography>
        <Button component={Link} to="/tps">
          Ver todos los TPs
        </Button>
      </Stack>
      <Paper variant="outlined">
        <List>
          {data.projects.length ? (
            data.projects.map((project) => (
              <ListItem
                key={project.projectId}
                divider
                secondaryAction={<StatusBadge value={project.role} />}
              >
                <ListItemText
                  primary={
                    <Button component={Link} to={`/tps/${project.projectId}`}>
                      {project.projectName}
                    </Button>
                  }
                  secondary={`${project.commissionName} · Próximo vencimiento: ${calendarDate(project.dueDate)} (UTC)`}
                  sx={{ pr: 9 }}
                />
              </ListItem>
            ))
          ) : (
            <ListItem>
              <ListItemText primary="Todavía no hay TPs en tus comisiones." />
            </ListItem>
          )}
        </List>
      </Paper>
      <Stack
        direction={{ xs: 'column', sm: 'row' }}
        sx={{ alignItems: { sm: 'center' }, justifyContent: 'space-between', gap: 1 }}
      >
        <Typography variant="h2">
          {isTeacher ? 'Entregas para seguimiento docente' : 'Mis entregas pendientes'} (
          {pending.length})
        </Typography>
        <Button component={Link} to="/entregas" sx={{ alignSelf: 'flex-start' }}>
          Ver todas las entregas
        </Button>
      </Stack>
      <Paper variant="outlined">
        <List>
          {pending.length ? (
            pending.map((delivery) => (
              <ListItem key={delivery.id} divider>
                <ListItemText
                  primary={
                    <Button component={Link} to={`/entregas/${delivery.id}`}>
                      {delivery.projectTitle}
                      {delivery.assignmentTitle ? ` · ${delivery.assignmentTitle}` : ''}
                    </Button>
                  }
                  secondary={`${delivery.teamName} · ${calendarDate(delivery.dueDate)}`}
                />
                <StatusBadge value={delivery.status} />
              </ListItem>
            ))
          ) : (
            <ListItem>
              <ListItemText primary="No tenés entregas pendientes de seguimiento." />
            </ListItem>
          )}
        </List>
      </Paper>
    </Stack>
  );
}
