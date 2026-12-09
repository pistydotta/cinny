import React, { ReactNode, useCallback } from 'react';
import { atom, useSetAtom } from 'jotai';
import * as css from './styles.css';

// On a phone the call card can't float: the screen is as wide as the message box, so wherever
// it sat it covered something. It docks here instead, in the page's flow right above the call
// bar, and the room above makes way for it. The slot exists on phones only.
export const callCardDockAtom = atom<HTMLElement | null>(null);

export function CallCardDock({ children }: { children?: ReactNode }) {
  const setDock = useSetAtom(callCardDockAtom);
  const slot = useCallback((el: HTMLDivElement | null) => setDock(el), [setDock]);
  return (
    <div className={css.CallCardDock}>
      <div ref={slot} />
      {children}
    </div>
  );
}
