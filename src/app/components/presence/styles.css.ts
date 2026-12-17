import { style } from '@vanilla-extract/css';
import { config } from 'folds';

export const AvatarPresence = style({
  display: 'flex',
  position: 'relative',
  flexShrink: 0,
});

export const AvatarPresenceBadge = style({
  position: 'absolute',
  bottom: 0,
  right: 0,
  transform: 'translate(25%, 25%)',
  zIndex: 1,

  display: 'flex',
  padding: config.borderWidth.B600,
  backgroundColor: 'inherit',
  borderRadius: config.radii.Round,
  overflow: 'hidden',
});

// Our theme makes folds' Pill 4px, which turns a larger dot into a square.
export const PresenceDot = style({
  borderRadius: config.radii.Round,
});
