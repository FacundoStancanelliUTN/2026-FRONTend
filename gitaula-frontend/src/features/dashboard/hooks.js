import { useQuery } from '@tanstack/react-query';
import { academicApi } from '../../shared/api/academic.js';
import { keys } from '../../shared/api/queryKeys';
import { useWorkView } from '../work-view/WorkViewProvider';
export function useAcademicOverview() {
  const { role } = useWorkView();
  return useQuery({
    queryKey: keys.dashboard(role),
    queryFn: ({ signal }) => academicApi.dashboard(role, { signal }),
    refetchInterval: 30_000,
    refetchIntervalInBackground: false,
  });
}

export function useAcademicProjects({ page = 0, size = 10, q = '' } = {}) {
  const { role } = useWorkView();
  const filters = { page, size, q, role };
  return useQuery({
    queryKey: keys.academicProjects(filters),
    queryFn: ({ signal }) => academicApi.projects(filters, { signal }),
    refetchInterval: 30000,
    refetchIntervalInBackground: false,
  });
}
export function useAcademicDeliveries({ page = 0, size = 10, q = '', status = 'ALL' } = {}) {
  const { role } = useWorkView();
  const filters = { page, size, q, role, status };
  return useQuery({
    queryKey: keys.academicDeliveries(filters),
    queryFn: ({ signal }) => academicApi.deliveries(filters, { signal }),
    refetchInterval: 30000,
    refetchIntervalInBackground: false,
  });
}
