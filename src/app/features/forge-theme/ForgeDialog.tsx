import React, { ReactNode, useEffect, useId, useRef } from 'react';
import { createPortal } from 'react-dom';
import FocusTrap from 'focus-trap-react';
import { Icon, Icons } from 'folds';
import { TipIconButton } from '../tooltips/TipIconButton';
import { tr } from '../translation/tr';
import * as css from './forgeDialog.css';

const FOCUSABLE =
  'button:not(:disabled), input:not(:disabled), textarea:not(:disabled), a[href], select:not(:disabled)';

export type ForgeDialogClassNames = { overlay?: string; panel?: string; close?: string };

// The app's dialog, over the whole window (a bottom sheet on phones). Escape or a click outside
// closes it, Tab stays inside, and focus goes back where it was. Games pass their own classes
// (games/ui/GameDialog.tsx). Its FocusTrap pauses the trap of a folds modal it opens from
// (Settings), which would otherwise close that modal on a click inside the dialog.
export function ForgeDialog({
  title,
  onClose,
  size,
  classNames,
  children,
}: {
  title: ReactNode;
  onClose: () => void;
  size?: 'sm' | 'md' | 'lg';
  classNames?: ForgeDialogClassNames;
  children: ReactNode;
}) {
  const titleId = useId();
  const panel = useRef<HTMLDivElement>(null);
  const close = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    const previous = document.activeElement;
    const initial = panel.current?.querySelector<HTMLElement>('[data-initial-focus]');
    (initial ?? close.current)?.focus();
    return () => {
      if (previous instanceof HTMLElement && previous.isConnected) previous.focus();
    };
  }, []);

  return createPortal(
    <div
      className={`${css.Overlay} ${classNames?.overlay ?? ''}`}
      role="presentation"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <FocusTrap
        focusTrapOptions={{
          initialFocus: false,
          fallbackFocus: () => panel.current ?? document.body,
          escapeDeactivates: false,
          allowOutsideClick: true,
          returnFocusOnDeactivate: false,
        }}
      >
        <div
          ref={panel}
          className={classNames?.panel ?? css.panel({ size })}
          role="dialog"
          aria-modal="true"
          aria-labelledby={titleId}
          onKeyDownCapture={(event) => {
            if (event.key === 'Escape') {
              event.stopPropagation();
              onClose();
            }
            if (event.key !== 'Tab') return;
            const focusable = panel.current?.querySelectorAll<HTMLElement>(FOCUSABLE);
            if (!focusable?.length) return;
            const first = focusable[0];
            const last = focusable[focusable.length - 1];
            if (event.shiftKey && document.activeElement === first) {
              event.preventDefault();
              last.focus();
            }
            if (!event.shiftKey && document.activeElement === last) {
              event.preventDefault();
              first.focus();
            }
          }}
        >
          <div className={css.Header}>
            <h2 id={titleId} className={css.Title}>
              {title}
            </h2>
            <TipIconButton
              ref={close}
              type="button"
              size="300"
              fill="None"
              className={classNames?.close ?? css.Close}
              onClick={onClose}
              label={tr('common.close', 'Close')}
            >
              <Icon size="100" src={Icons.Cross} />
            </TipIconButton>
          </div>
          {children}
        </div>
      </FocusTrap>
    </div>,
    document.body
  );
}
