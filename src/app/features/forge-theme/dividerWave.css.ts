import { createVar, keyframes, style } from '@vanilla-extract/css';
import { color } from 'folds';
import { forgeColor } from './forgeColor.css';
import { CYCLE_MS, LANDING, WAVE_CLIP, crestAt } from './ondinha';
import { forgeTint } from './tokens';

export const Divider = style({
  position: 'relative',
  zIndex: 1,
  pointerEvents: 'none',
  // Clip at the call bar, leaving room to spread sideways.
  clipPath: `inset(0 -${WAVE_CLIP}px)`,
  // The clip only hides: without this the spark still makes the page taller than the window,
  // and a click or focus can scroll everything up.
  overflowY: 'clip',
});

const impact = `${LANDING}%`;
const cycle = `${CYCLE_MS}ms linear infinite`;
const ember = forgeColor.Ember.Main;
const tip = createVar();
export const peak = `color-mix(in srgb, ${ember} 72%, ${tip})`;

// The tip is the transform origin. Translating a full-height box lands it on the
// bottom edge at any window height, then the tail contracts into that point.
const tail = '156px';
const glide = keyframes({
  '0%': {
    transform: `translateY(-${tail}) scaleY(0.44)`,
    opacity: 0,
    animationTimingFunction: 'cubic-bezier(0.333, 0.153, 0.667, 0.487)',
  },
  '6%': { opacity: 1 },
  [impact]: {
    transform: `translateY(calc(100% - ${tail})) scaleY(1)`,
    opacity: 1,
    animationTimingFunction: 'ease-out',
  },
  '75%, 100%': { transform: `translateY(calc(100% - ${tail})) scaleY(0)`, opacity: 0 },
});

// Hold the tip's colour at the foot of the divider while the two crests rise.
const contact = keyframes({
  '0%, 69.9%': { transform: 'scaleX(0)', opacity: 0 },
  [impact]: { transform: 'scaleX(0.25)', opacity: 1 },
  '71%': { transform: 'scaleX(1)', opacity: 1 },
  '74%, 100%': { transform: 'scaleX(1.5) scaleY(0)', opacity: 0 },
});

export const Motion = style({
  // The vertical Line is a 1px left border with zero content width.
  position: 'absolute',
  right: 0,
  top: 0,
  bottom: 0,
  width: '1px',
  color: ember,
  display: 'none',
  '@media': {
    '(prefers-reduced-motion: no-preference)': {
      selectors: {
        '.dark-theme:not(.forge-static-divider) &': {
          display: 'block',
          vars: { [tip]: `color-mix(in srgb, ${ember} 25%, ${color.Primary.OnMain})` },
        },
        '.light-theme:not(.forge-static-divider) &': {
          display: 'block',
          vars: { [tip]: color.Primary.Main },
        },
      },
    },
  },
  '::before': {
    content: '""',
    position: 'absolute',
    top: 0,
    bottom: 0,
    left: '-2px',
    width: '5px',
    background: [
      `radial-gradient(closest-side, ${tip} 30%, ${ember} 50%, transparent 85%) center calc(${tail} - 4px) / 5px 6px no-repeat`,
      `linear-gradient(transparent, ${forgeTint(
        ember,
        40
      )} 45%, ${ember} 82%, ${tip}) center top / 1px ${tail} no-repeat`,
    ].join(', '),
    transformOrigin: `center ${tail}`,
    animation: `${glide} ${cycle}`,
  },
  '::after': {
    content: '""',
    position: 'absolute',
    bottom: 0,
    left: '-8px',
    width: '17px',
    height: '4px',
    background: `radial-gradient(ellipse farthest-side at center bottom, ${tip}, ${peak} 40%, ${ember} 72%, transparent)`,
    transformOrigin: 'center bottom',
    animation: `${contact} ${cycle}`,
  },
});

export const Mirror = style({
  position: 'absolute',
  inset: 0,
  transform: 'scaleX(-1)',
});

const ripple = keyframes(
  Object.fromEntries(
    [0, LANDING, 71, 72, 73, 75, 78, 82, 86, 91, 96, 100].map((percent) => {
      const { distance, width, height, opacity } = crestAt(percent);
      return [
        `${percent}%`,
        { transform: `translateX(${distance}px) scale(${width}, ${height})`, opacity },
      ];
    })
  )
);

export const Crest = style({
  position: 'absolute',
  bottom: 0,
  left: 'calc(50% - 24px)',
  filter: 'saturate(1.65) brightness(1.08)',
  transformOrigin: 'center bottom',
  animation: `${ripple} ${cycle}`,
});
