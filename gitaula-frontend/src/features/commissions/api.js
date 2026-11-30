import { z } from 'zod';
import { businessHttp } from '../../shared/api/http.js';
import {
  commissionSchema,
  pageSchema,
  participantSchema,
  parseContract,
  parseId,
  roleSchema,
} from '../../shared/api/contracts';
export const commissionsApi = {
  update: (id, body) => businessHttp(`/commissions/${parseId(id)}`, { method: 'PATCH', body }),
  list: async (userId, { page = 0, size = 10, q = '', role } = {}, options) =>
    parseContract(
      pageSchema(commissionSchema).extend({ availableRoles: z.array(roleSchema) }),
      await businessHttp(
        `/commissions?${new URLSearchParams({ userId: String(parseId(userId)), page: String(page), size: String(size), q, ...(role ? { role } : {}) })}`,
        options,
      ),
    ),
  create: (commission) => businessHttp('/commissions', { method: 'POST', body: commission }),
  get: async (id, options) =>
    parseContract(commissionSchema, await businessHttp(`/commissions/${parseId(id)}`, options)),
  participants: async (id, options) =>
    parseContract(
      z.array(participantSchema),
      await businessHttp(`/commissions/${parseId(id)}/participants`, options),
    ),
  searchParticipants: async (id, { page = 0, size = 10, q = '' } = {}, options) =>
    parseContract(
      pageSchema(participantSchema),
      await businessHttp(
        `/commissions/${parseId(id)}/participants/search?${new URLSearchParams({ page: String(page), size: String(size), q })}`,
        options,
      ),
    ),
  enroll: (id, enrollment) =>
    businessHttp(`/commissions/${parseId(id)}/enrollments`, { method: 'POST', body: enrollment }),
  updateParticipant: (id, userId, participant) =>
    businessHttp(`/commissions/${parseId(id)}/participants/${parseId(userId)}`, {
      method: 'PATCH',
      body: participant,
    }),
};
