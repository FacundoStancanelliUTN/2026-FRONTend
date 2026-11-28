import { Link } from 'react-router-dom';
import { Button, Divider, Stack, Typography } from '@mui/material';
import { useAssignmentPresentations } from './assignments.js';
import { usePagedSearch, useValidPage } from '../../shared/lib/usePagedSearch.js';
import { PagePagination } from '../../shared/ui/PagePagination.jsx';
import { SearchForm } from '../../shared/ui/SearchForm.jsx';
import { StatusBadge } from '../../shared/ui/StatusBadge.jsx';
import { QueryWarning } from '../../shared/ui/QueryWarning.jsx';
import { LoadingState } from '../../shared/ui/LoadingState.jsx';
import { ErrorState } from '../../shared/ui/ErrorState.jsx';

export function AssignmentPresentations({ assignment, isTeacher }) {
  const search = usePagedSearch(`presentaciones-${assignment.id}`);
  const presentations = useAssignmentPresentations(assignment.id, search);
  useValidPage(presentations.data, search.page, search.setPage);
  const result = [403, 404].includes(presentations.error?.status) ? undefined : presentations.data;
  return (
    <Stack component="section" aria-label={`Presentaciones de ${assignment.title}`} spacing={2}>
      <Divider />
      <Typography variant="h3">
        {isTeacher ? 'Presentaciones de los equipos' : 'Presentación de mi equipo'}
      </Typography>
      {isTeacher && (
        <SearchForm
          query={search.q}
          label={`Buscar equipo en ${assignment.title}`}
          onSearch={search.search}
        />
      )}
      <QueryWarning query={presentations} />
      {presentations.isPending ? (
        <LoadingState />
      ) : !result || [403, 404].includes(presentations.error?.status) ? (
        <ErrorState error={presentations.error} retry={presentations.refetch} />
      ) : result.content.length ? (
        result.content.map((delivery) => (
          <Stack
            key={delivery.id}
            direction={{ xs: 'column', sm: 'row' }}
            spacing={1.5}
            sx={{ justifyContent: 'space-between', alignItems: { sm: 'center' } }}
          >
            <Stack spacing={1} sx={{ alignItems: 'flex-start' }}>
              <Typography>{delivery.teamName}</Typography>
              <StatusBadge value={delivery.status} />
            </Stack>
            <Button
              component={Link}
              to={`/equipos/${delivery.teamId}/entregas/${delivery.id}`}
              variant="outlined"
              aria-label={`Abrir ${assignment.title} de ${delivery.teamName}`}
            >
              {isTeacher ? 'Revisar presentación' : 'Abrir mi presentación'}
            </Button>
          </Stack>
        ))
      ) : (
        <Typography color="text.secondary">
          {search.q
            ? 'No encontramos presentaciones con esa búsqueda.'
            : isTeacher
              ? 'Las presentaciones aparecerán al confirmar los equipos.'
              : 'Necesitás un equipo confirmado para presentar esta entrega.'}
        </Typography>
      )}
      {result && (
        <PagePagination
          result={result}
          page={search.page}
          size={search.size}
          onPageChange={search.setPage}
          onSizeChange={search.setSize}
          busy={presentations.isFetching}
          label={`Paginación de presentaciones de ${assignment.title}`}
        />
      )}
    </Stack>
  );
}
