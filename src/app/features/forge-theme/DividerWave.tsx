import React, { useId } from 'react';
import { Line } from 'folds';
import * as css from './dividerWave.css';
import { CREST_HEIGHT } from './ondinha';

export function DividerWave() {
  const id = useId().replace(/:/g, '');
  return (
    <Line variant="Background" size="300" direction="Vertical" className={css.Divider}>
      <span className={css.Motion} aria-hidden>
        {['left', 'right'].map((side) => (
          <span key={side} className={side === 'left' ? css.Mirror : undefined}>
            <svg className={css.Crest} width="48" height={CREST_HEIGHT} focusable="false">
              <defs>
                <linearGradient id={`${id}-${side}`}>
                  <stop stopColor="currentColor" stopOpacity="0" />
                  <stop offset="18%" stopColor="currentColor" />
                  <stop offset="43%" stopColor={css.peak} />
                  <stop offset="57%" stopColor={css.peak} />
                  <stop offset="82%" stopColor="currentColor" />
                  <stop offset="100%" stopColor="currentColor" stopOpacity="0" />
                </linearGradient>
              </defs>
              <path
                d="M0 7.5 C6 7.5 7 5 11 5 C14 5 14 6 16 5.5 C19 5 20 1.5 24 1.5 C31 1.5 30 7.5 48 7.5"
                stroke={`url(#${id}-${side})`}
                strokeWidth="2.25"
                fill={`url(#${id}-${side})`}
                fillOpacity="0.72"
              />
            </svg>
          </span>
        ))}
      </span>
    </Line>
  );
}
