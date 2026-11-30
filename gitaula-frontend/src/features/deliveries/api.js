import { businessHttp } from '../../shared/api/http.js';
import {
  parseContract,
  parseId,
  deliverySchema,
  evaluationSchema,
} from '../../shared/api/contracts';
export const deliveriesApi = {
  saveSubmission: (id, body) =>
    businessHttp(`/deliveries/${parseId(id)}/submission`, { method: 'PUT', body }),
  create: (teamId, assignmentId) =>
    businessHttp(`/teams/${parseId(teamId)}/deliveries`, {
      method: 'POST',
      body: { assignmentId: parseId(assignmentId) },
    }),
  remove: (id) => businessHttp(`/deliveries/${parseId(id)}`, { method: 'DELETE' }),
  get: async (id, options) =>
    parseContract(deliverySchema, await businessHttp(`/deliveries/${parseId(id)}`, options)),
  update: (id, submission) =>
    businessHttp(`/deliveries/${parseId(id)}`, {
      method: 'PATCH',
      body: typeof submission === 'string' ? { status: submission } : submission,
    }),
  evaluate: async (id, body) =>
    parseContract(
      evaluationSchema,
      await businessHttp(`/deliveries/${parseId(id)}/evaluation`, { method: 'PUT', body }),
    ),
};
