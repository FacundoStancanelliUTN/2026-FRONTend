import { Link } from 'react-router-dom';
import { Button, Link as MuiLink, Paper, Stack, Typography } from '@mui/material';
import ArrowForwardIcon from '@mui/icons-material/ArrowForward';
import { calendarDate } from '../../shared/lib/domain';
import { StatusBadge } from '../../shared/ui/StatusBadge.jsx';

export function AcademicProjectList({ projects }) {
  return (
    <Stack spacing={2}>
      {projects.map((project) => (
        <Paper key={project.projectId} variant="outlined" sx={{ p: 2.5 }}>
          <Stack
            direction={{ xs: 'column', sm: 'row' }}
            spacing={2}
            sx={{ alignItems: { sm: 'center' } }}
          >
            <Stack spacing={0.75} sx={{ flex: 1, minWidth: 0, alignItems: 'flex-start' }}>
              <MuiLink
                component={Link}
                to={`/tps/${project.projectId}`}
                underline="hover"
                fontWeight={600}
              >
                {project.projectName}
              </MuiLink>
              <Typography variant="body2" color="text.secondary" sx={{ overflowWrap: 'anywhere' }}>
                Comisión: {project.commissionName} · Organización:{' '}
                {project.githubOrganization ?? 'Sin configurar'}
              </Typography>
              <Typography variant="body2" color="text.secondary">
                Próximo vencimiento: {calendarDate(project.dueDate)} (UTC)
              </Typography>
            </Stack>
            <Button
              component={Link}
              to={`/tps/${project.projectId}`}
              variant="outlined"
              endIcon={<ArrowForwardIcon />}
            >
              Abrir trabajo práctico
            </Button>
          </Stack>
        </Paper>
      ))}
    </Stack>
  );
}
export function AcademicDeliveryList({ deliveries, isTeacher }) {
  return (
    <Stack spacing={2}>
      {deliveries.map((delivery) => {
        const action = ['APPROVED', 'CHANGES_REQUESTED'].includes(delivery.status)
          ? 'Ver evaluación'
          : isTeacher
            ? 'Revisar entrega'
            : 'Abrir entrega';
        return (
          <Paper key={delivery.id} variant="outlined" sx={{ p: 2.5 }}>
            <Stack
              direction={{ xs: 'column', sm: 'row' }}
              spacing={2}
              sx={{ alignItems: { sm: 'center' } }}
            >
              <Stack spacing={0.75} sx={{ flex: 1, minWidth: 0, alignItems: 'flex-start' }}>
                <MuiLink
                  component={Link}
                  to={`/entregas/${delivery.id}`}
                  underline="hover"
                  fontWeight={600}
                >
                  {delivery.projectTitle}
                  {delivery.assignmentTitle ? ` · ${delivery.assignmentTitle}` : ''}
                </MuiLink>
                <Typography
                  variant="body2"
                  color="text.secondary"
                  sx={{ overflowWrap: 'anywhere' }}
                >
                  Comisión: {delivery.commissionName ?? 'Sin información'} · Organización:{' '}
                  {delivery.githubOrganization ?? 'Sin configurar'}
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  {delivery.teamName} · Entrega: {calendarDate(delivery.dueDate)} (UTC)
                </Typography>
                <StatusBadge value={delivery.status} />
              </Stack>
              <Button
                component={Link}
                to={`/entregas/${delivery.id}`}
                aria-label={`${action} de ${delivery.teamName}`}
                variant="outlined"
                endIcon={<ArrowForwardIcon />}
              >
                {action}
              </Button>
            </Stack>
          </Paper>
        );
      })}
    </Stack>
  );
}
