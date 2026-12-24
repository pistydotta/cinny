import React, { PointerEvent, useEffect, useState } from 'react';
import { isAndroidApp } from '../../android-app/androidApp';
import { tr } from '../../translation/tr';
import { gameButton } from '../ui/gameUi.css';
import type { TouchAction, TouchControl, TouchPad } from './touch';
import * as css from './football.css';

export const hasTouchControls = () =>
  isAndroidApp(navigator.userAgent) || window.matchMedia('(pointer: coarse)').matches;

export function TouchControls({ pad }: { pad: TouchPad }) {
  const [held, setHeld] = useState(() => ({ ...pad.held }));
  const refresh = () => setHeld({ ...pad.held });

  useEffect(() => {
    const reset = () => {
      pad.clear();
      setHeld({ ...pad.held });
    };
    window.addEventListener('blur', reset);
    document.addEventListener('visibilitychange', reset);
    return () => {
      window.removeEventListener('blur', reset);
      document.removeEventListener('visibilitychange', reset);
      pad.clear();
    };
  }, [pad]);

  const steer = (e: PointerEvent<HTMLElement>) => {
    const box = e.currentTarget.getBoundingClientRect();
    const radius = box.width / 3;
    pad.move(
      e.pointerId,
      (e.clientX - box.left - box.width / 2) / radius,
      (e.clientY - box.top - box.height / 2) / radius
    );
    refresh();
  };
  const down = (e: PointerEvent<HTMLElement>, control: TouchControl) => {
    e.preventDefault();
    if (e.button !== 0 || !pad.press(e.pointerId, control)) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    if (control === 'stick') steer(e);
    else refresh();
  };
  const up = (e: PointerEvent<HTMLElement>) => {
    pad.release(e.pointerId, e.type !== 'pointerup');
    refresh();
  };
  const button = (action: TouchAction, label: string, alternate?: string) => (
    <button
      type="button"
      className={`${gameButton({ variant: action === 'pass' ? 'primary' : 'secondary' })} ${
        css.TouchButton
      }`}
      aria-pressed={held[action]}
      data-action={action}
      onPointerDown={(e) => down(e, action)}
      onClick={(e) => {
        if (e.detail === 0 && pad.press(-1, action)) pad.release(-1);
      }}
    >
      {label}
      {alternate && <small>{alternate}</small>}
    </button>
  );
  return (
    <div
      className={css.TouchControls}
      onPointerUp={up}
      onPointerCancel={up}
      onLostPointerCapture={up}
      onContextMenu={(e) => e.preventDefault()}
    >
      <div
        role="group"
        aria-label={tr('football.touch.stick', 'Move and aim')}
        className={css.Stick}
        onPointerDown={(e) => down(e, 'stick')}
        onPointerMove={(e) => {
          if (e.currentTarget.hasPointerCapture(e.pointerId)) steer(e);
        }}
      >
        <svg className={css.Directions} viewBox="0 0 100 100" aria-hidden>
          <path d="M44 9l6-6 6 6 M91 44l6 6-6 6 M56 91l-6 6-6-6 M9 56l-6-6 6-6" />
        </svg>
        <span className={css.Thumb} style={{ transform: `translate(${held.mx}%, ${held.mz}%)` }} />
      </div>
      <div className={css.TouchActions}>
        {button('lob', tr('football.touch.lob', 'Lob'), tr('football.touch.cross', 'Cross'))}
        {button(
          'through',
          tr('football.touch.through', 'Through'),
          tr('football.touch.tackle', 'Tackle')
        )}
        {button('pass', tr('football.touch.pass', 'Pass'), tr('football.touch.switch', 'Switch'))}
        {button('shoot', tr('football.touch.shoot', 'Shoot'), tr('football.touch.slide', 'Slide'))}
        {button('sprint', tr('football.keys.sprint', 'Sprint'))}
      </div>
    </div>
  );
}
