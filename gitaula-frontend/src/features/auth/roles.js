export const accountRoles = {
  STUDENT: { label: 'Alumno', article: 'como alumno' },
  TEACHER: { label: 'Docente', article: 'como docente' },
};
export const roleLabel = (role) => accountRoles[role]?.label ?? role;
export const asRole = (role) => accountRoles[role]?.article ?? '';
