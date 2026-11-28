import { Stack } from '@mui/material';
import { useAcademicProjects } from '../dashboard/hooks.js';
import { AcademicProjectList } from '../dashboard/AcademicLists.jsx';
import { PagePagination } from '../../shared/ui/PagePagination.jsx';
import { PageHeader } from '../../shared/ui/PageHeader.jsx';
import { LoadingState } from '../../shared/ui/LoadingState.jsx';
import { ErrorState } from '../../shared/ui/ErrorState.jsx';
import { EmptyState } from '../../shared/ui/EmptyState.jsx';
import { QueryWarning } from '../../shared/ui/QueryWarning.jsx';
import { SearchForm } from '../../shared/ui/SearchForm.jsx';
import { usePagedSearch, useValidPage } from '../../shared/lib/usePagedSearch.js';
import { useWorkView } from '../work-view/WorkViewProvider';
export function ProjectsPage() {
  const { role } = useWorkView();
  const search = usePagedSearch();
  const overview = useAcademicProjects(search);
  useValidPage(overview.data, search.page, search.setPage);
  const result = overview.data;
  return (
    <Stack spacing={3}>
      <PageHeader
        eyebrow={role === 'TEACHER' ? 'VISTA DOCENTE' : 'VISTA ALUMNO'}
        title="Trabajos prácticos"
      >
        Todos los TPs de tus comisiones. Dentro de cada uno encontrás equipos, repositorios,
        entregas y rúbrica.
      </PageHeader>
      <SearchForm query={search.q} label="Buscar TP o comisión" onSearch={search.search} />
      <QueryWarning query={overview} />
      {overview.isPending ? (
        <LoadingState />
      ) : !overview.data ? (
        <ErrorState error={overview.error} retry={overview.refetch} />
      ) : result.content.length ? (
        <AcademicProjectList projects={result.content} />
      ) : (
        <EmptyState
          title={
            search.q
              ? 'No encontramos trabajos prácticos con esa búsqueda'
              : 'Todavía no hay trabajos prácticos en esta vista'
          }
        >
          Los TPs aparecerán cuando un docente los cree en tus comisiones.
        </EmptyState>
      )}
      {result && (
        <PagePagination
          result={result}
          page={search.page}
          size={search.size}
          onPageChange={search.setPage}
          onSizeChange={search.setSize}
          busy={overview.isFetching}
        />
      )}
    </Stack>
  );
}
