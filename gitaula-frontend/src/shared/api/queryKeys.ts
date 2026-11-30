type Id = string | number | undefined;
const resource = (name: string, id: Id) => [name, String(id)] as const;
export const keys = {
  session: ['session'] as const,
  commissions: (
    id: Id,
    filters: { page: number; size: number; q: string; role?: 'TEACHER' | 'STUDENT' },
  ) => ['commissions', id, filters] as const,
  commission: (id: Id) => resource('commission', id),
  participants: (id: Id) => resource('participants', id),
  projects: (id: Id) => resource('projects', id),
  project: (id: Id) => resource('project', id),
  team: (id: Id) => resource('team', id),
  delivery: (id: Id) => resource('delivery', id),
  assignments: (id: Id) => resource('assignments', id),
  assignmentPage: (id: Id, filters: { page: number; size: number; q: string }, teamId?: Id) =>
    ['assignments', 'paged', teamId ? 'team' : 'project', String(teamId ?? id), filters] as const,
  assignmentPresentations: (id: Id, filters: { page: number; size: number; q: string }) =>
    ['assignments', 'presentations', String(id), filters] as const,
  rubric: (id: Id) => resource('rubric', id),
  dashboard: (role?: 'TEACHER' | 'STUDENT') => ['dashboard', role] as const,
  academicProjects: (filters: { page: number; size: number; q: string; role: string }) =>
    ['academic-projects', filters] as const,
  academicDeliveries: (filters: {
    page: number;
    size: number;
    q: string;
    role: string;
    status: string;
  }) => ['academic-deliveries', filters] as const,
  commissionProjects: (id: Id, filters: { page: number; size: number; q: string }) =>
    ['commission-projects', String(id), filters] as const,
  participantPage: (id: Id, filters: { page: number; size: number; q: string }) =>
    ['participant-page', String(id), filters] as const,
  notifications: (filters: { page: number; size: number; q: string; status: string }) =>
    ['notifications', filters] as const,
  events: ['github-events'] as const,
  repository: (id: Id) => resource('repository', id),
};
export const invalidations = {
  commissions: [['commissions']],
  commission: [
    ['commissions'],
    ['commission'],
    ['dashboard'],
    ['academic-projects'],
    ['commission-projects'],
  ],
  participant: [
    ['commissions'],
    ['commission'],
    ['participants'],
    ['participant-page'],
    ['commission-projects'],
    ['assignments'],
    ['project'],
    ['team'],
    ['delivery'],
    ['dashboard'],
    ['academic-projects'],
    ['academic-deliveries'],
  ],
  project: [
    ['team'],
    ['notifications'],
    ['repository'],
    ['projects'],
    ['project'],
    ['assignments'],
    ['delivery'],
    ['dashboard'],
    ['academic-projects'],
    ['academic-deliveries'],
    ['commission-projects'],
  ],
  assignment: [
    ['assignments'],
    ['delivery'],
    ['team'],
    ['project'],
    ['dashboard'],
    ['academic-projects'],
    ['academic-deliveries'],
    ['notifications'],
  ],
  team: [
    ['assignments'],
    ['project'],
    ['team'],
    ['delivery'],
    ['repository'],
    ['dashboard'],
    ['academic-projects'],
    ['academic-deliveries'],
    ['notifications'],
  ],
  rubric: [['rubric'], ['assignments'], ['delivery']],
  delivery: [
    ['team'],
    ['assignments'],
    ['delivery'],
    ['project'],
    ['dashboard'],
    ['notifications'],
    ['academic-projects'],
    ['academic-deliveries'],
  ],
  notification: [['notifications'], ['dashboard']],
} as const;
