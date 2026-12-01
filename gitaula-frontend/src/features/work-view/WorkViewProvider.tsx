import { createContext, useContext, type ReactNode } from 'react';
import { useCurrentUser } from '../auth/useCurrentUser';
import type { Role } from '../../shared/api/contracts';
interface WorkView {
  role: Role;
}
const WorkViewContext = createContext<WorkView | null>(null);
export const useWorkView = () => useContext(WorkViewContext);
/**
 * La vista es el rol de cuenta con el que se inició la sesión. No se puede cambiar
 * desde la interfaz: el backend sólo autoriza recursos de ese rol. Para usar el
 * otro rol hay que cerrar sesión e ingresar de nuevo.
 */
export function WorkViewProvider({ children }: { children: ReactNode }) {
  const user = useCurrentUser();
  if (!user) return null;
  return (
    <WorkViewContext.Provider value={{ role: user.role }}>{children}</WorkViewContext.Provider>
  );
}
