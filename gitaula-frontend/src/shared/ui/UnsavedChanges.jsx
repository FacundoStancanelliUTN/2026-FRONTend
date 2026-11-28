import { createContext, useCallback, useContext, useEffect, useId, useRef, useState } from 'react';
import { useBlocker, useBeforeUnload } from 'react-router-dom';
import { ConfirmDialog } from './ConfirmDialog.jsx';
import { useAuth } from '../../features/auth/AuthProvider';
const DirtyContext = createContext({
  register: () => {},
  clear: () => {},
  beforeAction: (action) => action(),
});
export function useUnsavedChanges(dirty) {
  const { register } = useContext(DirtyContext);
  const id = useId();
  useEffect(() => {
    register(id, dirty);
    return () => register(id, false);
  }, [dirty, id, register]);
  return useCallback(() => register(id, false), [id, register]);
}
export const useMarkChangesSaved = () => useContext(DirtyContext).clear;
export const useDiscardBeforeAction = () => useContext(DirtyContext).beforeAction;
// Section panels stay mounted; moving between them preserves all form drafts.
function changesPage(current, next) {
  if (current.pathname !== next.pathname) return true;
  const before = new URLSearchParams(current.search);
  const after = new URLSearchParams(next.search);
  before.delete('seccion');
  after.delete('seccion');
  return before.toString() !== after.toString();
}
export function UnsavedChangesProvider({ children }) {
  const entries = useRef(new Set());
  const [pendingAction, setPendingAction] = useState(null);
  const auth = useAuth();
  const register = useCallback((id, dirty) => {
    if (dirty) entries.current.add(id);
    else entries.current.delete(id);
  }, []);
  const beforeAction = useCallback((action, { discardOnConfirm = false } = {}) => {
    if (entries.current.size) setPendingAction({ run: action, discardOnConfirm });
    else action();
  }, []);
  const shouldBlock = useCallback(
    ({ currentLocation, nextLocation }) =>
      Boolean(auth?.user) &&
      auth?.status !== 'closing' &&
      entries.current.size > 0 &&
      changesPage(currentLocation, nextLocation),
    [auth?.status, auth?.user],
  );
  const blocker = useBlocker(shouldBlock);
  useBeforeUnload(
    useCallback((event) => {
      if (entries.current.size) {
        event.preventDefault();
        event.returnValue = '';
      }
    }, []),
  );
  function cancel() {
    if (pendingAction) setPendingAction(null);
    else blocker.reset?.();
  }
  function proceed() {
    if (pendingAction) {
      const action = pendingAction;
      setPendingAction(null);
      if (action.discardOnConfirm) entries.current.clear();
      action.run();
    } else {
      entries.current.clear();
      blocker.proceed?.();
    }
  }
  return (
    <DirtyContext.Provider value={{ register, beforeAction, clear: () => entries.current.clear() }}>
      {children}
      <ConfirmDialog
        open={blocker.state === 'blocked' || Boolean(pendingAction)}
        title="Tenés cambios sin guardar"
        confirmLabel="Descartar y continuar"
        onCancel={cancel}
        onConfirm={proceed}
      >
        Si continuás se perderán los cambios de este formulario.
      </ConfirmDialog>
    </DirtyContext.Provider>
  );
}
