import { style } from '@vanilla-extract/css';
import { config, toRem } from 'folds';

// Settings > Voz e vídeo: controls sized like the other tabs' dropdowns and fields.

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
