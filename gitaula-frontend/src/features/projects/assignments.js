import { useQuery } from '@tanstack/react-query';
import { z } from 'zod';
import { businessHttp } from '../../shared/api/http.js';
import {
  idSchema,
  parseContract,
  parseId,
  rubricSchema,
  statusSchema,
  pageSchema,
} from '../../shared/api/contracts';
import { keys, invalidations } from '../../shared/api/queryKeys';
import { useDomainMutation } from '../../shared/api/useDomainMutation';

const presentationSchema = z.object({
  id: idSchema,
  teamId: idSchema,
  teamName: z.string(),
  status: statusSchema,
});
const assignmentSchema = z.object({
  id: idSchema,
  projectId: idSchema,
  title: z.string().min(1),
  description: z.string(),
  dueDate: z.iso.date().nullable(),
  allowLate: z.boolean(),
  published: z.boolean(),
  rubric: rubricSchema.nullable(),
  deliveries: z.array(presentationSchema),
});
const queryParams = ({ page = 0, size = 10, q = '' } = {}) =>
  new URLSearchParams({ page: String(page), size: String(size), q });
export const assignmentsApi = {
  remove: (id) => businessHttp(`/assignments/${parseId(id)}`, { method: 'DELETE' }),
  saveRubric: (id, body) =>
    businessHttp(`/assignments/${parseId(id)}/rubric`, { method: 'PUT', body }),
  removeRubric: (id) => businessHttp(`/assignments/${parseId(id)}/rubric`, { method: 'DELETE' }),
  search: async (projectId, filters, teamId, options) =>
    parseContract(
      pageSchema(assignmentSchema),
      await businessHttp(
        `${teamId ? `/teams/${parseId(teamId)}` : `/projects/${parseId(projectId)}`}/assignments/search?${queryParams(filters)}`,
        options,
      ),
    ),
  presentations: async (id, filters, options) =>
    parseContract(
      pageSchema(presentationSchema),
      await businessHttp(
        `/assignments/${parseId(id)}/deliveries/search?${queryParams(filters)}`,
        options,
      ),
    ),
  list: async (projectId, options) =>
    parseContract(
      z.array(assignmentSchema),
      await businessHttp(`/projects/${parseId(projectId)}/assignments`, options),
    ),
  save: async (projectId, id, body) =>
    parseContract(
      assignmentSchema,
      await businessHttp(
        id ? `/assignments/${parseId(id)}` : `/projects/${parseId(projectId)}/assignments`,
        { method: id ? 'PUT' : 'POST', body },
      ),
    ),
  publish: async (id) =>
    parseContract(
      assignmentSchema,
      await businessHttp(`/assignments/${parseId(id)}/publication`, { method: 'POST' }),
    ),
};
export function useAssignments(projectId) {
  return useQuery({
    queryKey: keys.assignments(projectId),
    queryFn: ({ signal }) => assignmentsApi.list(projectId, { signal }),
    refetchInterval: 30000,
  });
}
export function useSaveAssignment(projectId, onSuccess) {
  return useDomainMutation(
    ({ id, body }) => assignmentsApi.save(projectId, id, body),
    invalidations.assignment,
    'Entrega guardada.',
    onSuccess,
  );
}
export function usePublishAssignment(onSuccess) {
  return useDomainMutation(
    assignmentsApi.publish,
    invalidations.assignment,
    'Entrega publicada para los equipos.',
    onSuccess,
  );
}

export function useAssignmentPage(projectId, { page = 0, size = 10, q = '' } = {}, teamId) {
  const filters = { page, size, q };
  return useQuery({
    queryKey: keys.assignmentPage(projectId, filters, teamId),
    queryFn: ({ signal }) => assignmentsApi.search(projectId, filters, teamId, { signal }),
    enabled: Boolean(projectId),
    refetchInterval: 30000,
    refetchIntervalInBackground: false,
  });
}
export function useAssignmentPresentations(id, { page = 0, size = 10, q = '' } = {}) {
  const filters = { page, size, q };
  return useQuery({
    queryKey: keys.assignmentPresentations(id, filters),
    queryFn: ({ signal }) => assignmentsApi.presentations(id, filters, { signal }),
    enabled: Boolean(id),
    refetchInterval: 30000,
    refetchIntervalInBackground: false,
  });
}
