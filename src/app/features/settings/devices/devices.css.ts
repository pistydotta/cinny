import { style } from '@vanilla-extract/css';
import { color, toRem } from 'folds';
import { forgeColor } from '../../forge-theme/forgeColor.css';
import { forgeRadius, forgeSpace } from '../../forge-theme/tokens';

export const Symbol = style({
  display: 'block',
  color: forgeColor.Text.Secondary,
  // On the smallest phones the name needs its room.
  '@media': { '(max-width: 380px)': { display: 'none' } },
});

export const ThisDevice = style({
  display: 'inline-block',
  marginRight: forgeSpace.S200,
  fontWeight: 600,
  color: color.Success.Main,
});

// The server's ID for the device, small after its name: support may ask for it.
export const DeviceId = style({
  display: 'inline-block',
  marginLeft: forgeSpace.S200,
  color: forgeColor.Text.Faint,
});

// Lined up with the device's name, past its icon.
export const Details = style({
  paddingLeft: toRem(40),
  '@media': { '(max-width: 380px)': { paddingLeft: 0 } },
});
export const Rename = style({ marginTop: forgeSpace.S200 });

export const Loading = style({
  display: 'block',
  width: toRem(160),
  height: toRem(14),
  borderRadius: forgeRadius.control,
  backgroundColor: color.SurfaceVariant.Container,
});
