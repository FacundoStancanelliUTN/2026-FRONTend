import { QueryWarning } from '../../shared/ui/QueryWarning.jsx';
import { useState } from 'react';
import { EditCommissionDialog } from './EditCommissionDialog.jsx';
import { Link, useParams } from 'react-router-dom';
import { Button, List, ListItem, ListItemText, Paper, Stack, Typography } from '@mui/material';
import { useCommission } from './hooks.js';
import { useCommissionProjects } from '../projects/hooks.js';
import { ParticipantsPanel } from './ParticipantsPanel.jsx';
import { EmptyState } from '../../shared/ui/EmptyState.jsx';
import { ErrorState } from '../../shared/ui/ErrorState.jsx';
import { PageErrorState } from '../../shared/ui/PageErrorState.jsx';
import { LoadingState } from '../../shared/ui/LoadingState.jsx';
import { PagePagination } from '../../shared/ui/PagePagination.jsx';
import { SearchForm } from '../../shared/ui/SearchForm.jsx';
import { usePagedSearch, useValidPage } from '../../shared/lib/usePagedSearch.js';
import { PageHeader } from '../../shared/ui/PageHeader.jsx';
import { StatusBadge } from '../../shared/ui/StatusBadge.jsx';
import { SectionTabs } from '../../shared/ui/SectionTabs.jsx';
import { useSectionNavigation } from '../../shared/lib/useSectionNavigation.js';
import { label } from '../../shared/lib/domain';
export function CommissionDetailPage() {
  const [editing, setEditing] = useState(false);
  const { commissionId } = useParams();
  const commission = useCommission(commissionId);
  const search = usePagedSearch('tps');
  const projects = useCommissionProjects(commissionId, search);
  useValidPage(projects.data, search.page, search.setPage);
  const [tab, setTab] = useSectionNavigation(['trabajos', 'participantes']);
  if (commission.isPending) return <LoadingState />;
  if (commission.isError && (!commission.data || [403, 404].includes(commission.error.status)))
    return <PageErrorState error={commission.error} retry={commission.refetch} />;
  const data = commission.data;
  const isTeacher = data.role === 'TEACHER';
  return (
    <Stack spacing={3}>
      <QueryWarning query={commission} />
      <PageHeader
        eyebrow={data.subjectName}
        title={data.commissionName}
        actions={
          isTeacher && (
            <Stack direction="row" sx={{ gap: 1, flexWrap: 'wrap' }}>
              <Button variant="outlined" onClick={() => setEditing(true)}>
                Editar comisión
              </Button>
              <Button
                variant="contained"
                component={Link}
                to={`/comisiones/${commissionId}/tps/nuevo`}
              >
                Crear TP
              </Button>
            </Stack>
          )
        }
      >
        {label(data.term)} {data.year} · <StatusBadge value={data.role} />
        {data.githubOrganization && (
          <Typography color="text.secondary">GitHub: {data.githubOrganization}</Typography>
        )}
      </PageHeader>
      {editing && isTeacher && (
        <EditCommissionDialog commission={data} onClose={() => setEditing(false)} />
      )}
      <SectionTabs
        label="Secciones de la comisión"
        id="commission"
        value={tab}
        onChange={setTab}
        sections={[
          {
            key: 'trabajos',
            title: 'Trabajos prácticos',
            description: 'Equipos, entregas y evaluación de cada TP',
          },
          {
            key: 'participantes',
            title: 'Participantes',
            description: 'Docentes, alumnos y roles de esta comisión',
          },
        ]}
      />
      <section
        role="tabpanel"
        hidden={tab !== 'trabajos'}
        id="commission-panel-trabajos"
        aria-labelledby="commission-tab-trabajos"
      >
        <Stack spacing={2}>
          <SearchForm query={search.q} label="Buscar TP de la comisión" onSearch={search.search} />
          <QueryWarning query={projects} />
          {projects.isPending ? (
            <LoadingState />
          ) : projects.isError ? (
            <ErrorState error={projects.error} retry={projects.refetch} />
          ) : projects.data.content.length ? (
            <Paper variant="outlined">
              <List>
                {projects.data.content.map((project) => (
                  <ListItem key={project.projectId} divider>
                    <ListItemText
                      primary={
                        <Button
                          variant="outlined"
                          component={Link}
                          to={`/tps/${project.projectId}`}
                        >
                          {project.projectName}
                        </Button>
                      }
                      secondary={label(project.teamFormationMode)}
                    />
                  </ListItem>
                ))}
              </List>
            </Paper>
          ) : (
            <EmptyState title="Todavía no hay trabajos prácticos">
              Los TPs de la comisión aparecerán acá.
            </EmptyState>
          )}
          {projects.data && (
            <PagePagination
              result={projects.data}
              page={search.page}
              size={search.size}
              onPageChange={search.setPage}
              onSizeChange={search.setSize}
              busy={projects.isFetching}
            />
          )}
        </Stack>
      </section>
      <section
        role="tabpanel"
        hidden={tab !== 'participantes'}
        id="commission-panel-participantes"
        aria-labelledby="commission-tab-participantes"
      >
        <ParticipantsPanel
          commissionId={commissionId}
          isTeacher={isTeacher}
          githubOrganization={data.githubOrganization}
        />
      </section>
    </Stack>
  );
}
