import { Stack, Tab, Tabs } from '@mui/material';
import { useSearchParams } from 'react-router-dom';
import { useAcademicDeliveries } from '../dashboard/hooks.js';
import { AcademicDeliveryList } from '../dashboard/AcademicLists.jsx';
import { PagePagination } from '../../shared/ui/PagePagination.jsx';
import { PageHeader } from '../../shared/ui/PageHeader.jsx';
import { LoadingState } from '../../shared/ui/LoadingState.jsx';
import { ErrorState } from '../../shared/ui/ErrorState.jsx';
import { EmptyState } from '../../shared/ui/EmptyState.jsx';
import { QueryWarning } from '../../shared/ui/QueryWarning.jsx';
import { SearchForm } from '../../shared/ui/SearchForm.jsx';
import { usePagedSearch, useValidPage } from '../../shared/lib/usePagedSearch.js';
import { useWorkView } from '../work-view/WorkViewProvider';
const filters = {
  todas: 'ALL',
  revision: 'REVIEW',
  cambios: 'CHANGES_REQUESTED',
  aprobadas: 'APPROVED',
};
export function DeliveriesPage() {
  const { role } = useWorkView();
  const search = usePagedSearch();
  const [params, setParams] = useSearchParams();
  const selected = Object.hasOwn(filters, params.get('estado')) ? params.get('estado') : 'todas';
  const overview = useAcademicDeliveries({ ...search, status: filters[selected] });
  useValidPage(overview.data, search.page, search.setPage);
  const result = overview.data;
  return (
    <Stack spacing={3}>
      <PageHeader
        eyebrow={role === 'TEACHER' ? 'VISTA DOCENTE' : 'VISTA ALUMNO'}
        title="Entregas y evaluaciones"
      >
        {role === 'TEACHER'
          ? 'Elegí una entrega para revisar su actividad y cargar puntajes, devolución y resultado.'
          : 'Consultá el estado de tus entregas, las devoluciones y los puntajes en un solo lugar.'}
      </PageHeader>
      <SearchForm
        query={search.q}
        label="Buscar entrega por TP, nombre o equipo"
        onSearch={search.search}
      />
      <Tabs
        value={selected}
        onChange={(_, value) =>
          setParams((previous) => {
            const next = new URLSearchParams(previous);
            next.delete('page');
            if (value === 'todas') next.delete('estado');
            else next.set('estado', value);
            return next;
          })
        }
        aria-label="Filtrar entregas"
        variant="scrollable"
        allowScrollButtonsMobile
      >
        <Tab value="todas" label="Todas" />
        <Tab value="revision" label="En revisión" />
        <Tab value="cambios" label="Con cambios" />
        <Tab value="aprobadas" label="Aprobadas" />
      </Tabs>
      <QueryWarning query={overview} />
      {overview.isPending ? (
        <LoadingState />
      ) : !overview.data ? (
        <ErrorState error={overview.error} retry={overview.refetch} />
      ) : result.content.length ? (
        <AcademicDeliveryList deliveries={result.content} isTeacher={role === 'TEACHER'} />
      ) : (
        <EmptyState title="No hay entregas en esta vista">
          Probá otro filtro o búsqueda. Las entregas aparecen al confirmar los equipos de un TP.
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
