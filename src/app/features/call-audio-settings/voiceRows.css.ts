import { style } from '@vanilla-extract/css';
import { config, toRem } from 'folds';

// Settings > Voice & video: controls sized like the other sections' dropdowns and fields.

export const DeviceSelect = style({
  maxWidth: toRem(280),
  minWidth: toRem(160),
  justifyContent: 'space-between',
});

export const DeviceMenu = style({
  width: toRem(300),
  maxWidth: '90vw',
  padding: config.space.S100,
});

export const Volume = style({
  display: 'flex',
  alignItems: 'center',
  gap: config.space.S300,
});
