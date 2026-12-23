import { ReactNode, createContext, useContext } from 'react';
import { createPortal } from 'react-dom';

// Where a section's main action (Criar conta, Criar webhook) goes: the right of the page's
// header, beside the tabs. Each section owns its action and its dialog.
export const AdminActionSlot = createContext<HTMLElement | null>(null);

export function AdminAction({ children }: { children: ReactNode }) {
  const slot = useContext(AdminActionSlot);
  // The header mounts its spot first; the action appears once it exists.
  return slot ? createPortal(children, slot) : null;
}
