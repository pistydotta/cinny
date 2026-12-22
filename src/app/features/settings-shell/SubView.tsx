import React, { createContext, ReactNode, useContext } from 'react';
import * as css from './settingsShell.css';

// Ends a search and stays on the section it was called from.
export const LeaveSearchContext = createContext<() => void>(() => undefined);
export const useLeaveSearch = () => useContext(LeaveSearchContext);

// A screen opened from a row (an image pack, raw account data). It brings its own header with a
// way back, and covers the section it came from.
export function SubView({ children }: { children: ReactNode }) {
  return <div className={css.SubView}>{children}</div>;
}
