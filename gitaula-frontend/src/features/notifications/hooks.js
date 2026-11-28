import { useQuery, useQueryClient } from '@tanstack/react-query';
import { academicApi } from '../../shared/api/academic.js';
import { keys, invalidations } from '../../shared/api/queryKeys';
import { useDomainMutation } from '../../shared/api/useDomainMutation';
export const useNotifications = ({ page = 0, size = 10, q = '', status = 'ALL' } = {}) =>
  useQuery({
    queryKey: keys.notifications({ page, size, q, status }),
    queryFn: ({ signal }) => academicApi.notifications({ page, size, q, status }, { signal }),
    refetchInterval: 30_000,
    refetchIntervalInBackground: false,
  });
export const useReadNotification = () =>
  useDomainMutation(
    (id) => academicApi.readNotification(id),
    invalidations.notification,
    'Notificación marcada como leída.',
  );

// The unread total covers the entire account, independently of list pagination and work view.
export function useUnreadNotifications() {
  const query = useNotifications({ page: 0, size: 1, q: '', status: 'UNREAD' });
  return { ...query, count: query.data?.totalElements };
}

export function useReadAllNotifications() {
  const client = useQueryClient();
  return useDomainMutation(
    async () => {
      // Initial list requests may have started before the bulk update. Abort them
      // so invalidation always fetches the new read flags and totals.
      await client.cancelQueries({ queryKey: ['notifications'] });
      try {
        return await academicApi.readAllNotifications();
      } catch (error) {
        if (error.name !== 'AbortError')
          await client.invalidateQueries({ queryKey: ['notifications'] });
        throw error;
      }
    },
    invalidations.notification,
    'Notificaciones marcadas como leídas.',
  );
}
