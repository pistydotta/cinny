import { style } from '@vanilla-extract/css';
import { color, config, toRem } from 'folds';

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

// What the chosen camera sees, mirrored like a call's own picture.
export const CameraPreview = style({
  width: toRem(240),
  maxWidth: '100%',
  aspectRatio: '16 / 9',
  objectFit: 'cover',
  transform: 'scaleX(-1)',
  borderRadius: config.radii.R300,
  backgroundColor: color.Background.Container,
});
