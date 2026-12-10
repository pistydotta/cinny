import { style } from '@vanilla-extract/css';
import { color } from 'folds';
import { forgeColor } from '../forge-theme/forgeColor.css';
import { forgeRadius } from '../forge-theme/tokens';

// Slider fill, thumb and focus ring: ember reads on the dark panel, the wine doesn't.
const ember = forgeColor.Ember.Main;

export const Slider = style({
  appearance: 'none',
  WebkitAppearance: 'none',
  minWidth: 0,
  flex: 1,
  width: '100%',
  height: 24,
  margin: 0,
  background: 'transparent',
  cursor: 'pointer',
  ':focus-visible': {
    outline: `2px solid ${ember}`,
    outlineOffset: 3,
    borderRadius: 6,
  },
  ':disabled': { opacity: 0.4, cursor: 'default' },
  selectors: {
    '&::-webkit-slider-runnable-track': {
      height: 4,
      borderRadius: forgeRadius.pill,
      background: `linear-gradient(to right, ${ember} var(--voice-volume, 100%), ${color.Surface.ContainerLine} var(--voice-volume, 100%))`,
    },
    '&::-webkit-slider-thumb': {
      appearance: 'none',
      WebkitAppearance: 'none',
      width: 12,
      height: 12,
      borderRadius: '50%',
      background: ember,
      border: `2px solid ${color.Surface.Container}`,
      marginTop: -4,
      boxShadow: `0 0 0 1px ${ember}`,
    },
    '&::-moz-range-track': {
      height: 4,
      borderRadius: forgeRadius.pill,
      background: color.Surface.ContainerLine,
    },
    '&::-moz-range-progress': { height: 4, borderRadius: forgeRadius.pill, background: ember },
    '&::-moz-range-thumb': {
      width: 10,
      height: 10,
      borderRadius: '50%',
      background: ember,
      border: `2px solid ${color.Surface.Container}`,
    },
  },
});
