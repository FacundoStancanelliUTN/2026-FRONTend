import { z } from 'zod';
import { businessHttp, http } from './http.js';
import {
  parseContract,
  parseId,
  idSchema,
  notificationSchema,
  pageSchema,
  projectSummarySchema,
  roleSchema,
  statusSchema,
  rubricSchema,
} from './contracts';
const projectListSchema = projectSummarySchema.extend({
  role: roleSchema,
  commissionName: z.string(),
  githubOrganization: z.string().nullable().optional(),
  dueDate: z.string().nullable(),
});
const deliveryListSchema = z.object({
  id: idSchema,
  status: statusSchema,
  projectTitle: z.string(),
  commissionName: z.string().nullable().optional(),
  githubOrganization: z.string().nullable().optional(),
  assignmentTitle: z.string().optional(),
  assignmentId: idSchema.optional(),
  teamName: z.string(),
  role: roleSchema,
  dueDate: z.string().nullable(),
});
const dashboardSchema = z.object({
  projects: z.array(projectListSchema),
  deliveries: z.array(deliveryListSchema),
  unreadNotificationCount: z.number().int().nonnegative(),
});
const listParams = ({ page = 0, size = 10, q = '', role, status } = {}) =>
  new URLSearchParams({
    page: String(page),
    size: String(size),
    q,
    ...(role ? { role } : {}),
    ...(status ? { status } : {}),
  });
export const academicApi = {
  projects: async (filters, options) =>
    parseContract(
      pageSchema(projectListSchema),
      await http(`/projects?${listParams(filters)}`, options),
    ),
  deliveries: async (filters, options) =>
    parseContract(
      pageSchema(deliveryListSchema),
      await http(`/deliveries?${listParams(filters)}`, options),
    ),
  commissionProjects: async (id, filters, options) =>
    parseContract(
      pageSchema(projectListSchema),
      await businessHttp(
        `/commissions/${parseId(id)}/projects/search?${listParams(filters)}`,
        options,
      ),
    ),
  readAllNotifications: () => http('/notifications/read-all', { method: 'PATCH' }),
  dashboard: async (role, options) =>
    parseContract(
      dashboardSchema,
      await http(`/dashboard${role ? `?${new URLSearchParams({ role })}` : ''}`, options),
    ),
  notifications: async ({ page = 0, size = 10, q = '', status = 'ALL' } = {}, options) =>
    parseContract(
      pageSchema(notificationSchema),
      await http(
        `/notifications?${new URLSearchParams({ page: String(page), size: String(size), q, status })}`,
        options,
      ),
    ),
  readNotification: (id) => http(`/notifications/${parseId(id)}/read`, { method: 'PATCH' }),
  rubric: async (id, options) =>
    parseContract(
      rubricSchema.nullable(),
      await businessHttp(`/projects/${parseId(id)}/rubric`, options),
    ),
  saveRubric: (id, body) =>
    businessHttp(`/projects/${parseId(id)}/rubric`, { method: 'PUT', body }),
};
