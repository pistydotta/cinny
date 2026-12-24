import { style } from '@vanilla-extract/css';
import { color, config, toRem } from 'folds';
import { forgeColor } from '../forge-theme/forgeColor.css';
import { forgeRadius, forgeSpace, forgeType } from '../forge-theme/tokens';

// One card for a person everywhere (docs/design-direction.md, "Person cards"): the profile
// card from the member list and the timeline, and the call card from a voice room.
export const PERSON_CARD_WIDTH = toRem(288);

export const Header = style({
  padding: `${forgeSpace.S300} ${forgeSpace.S300} ${forgeSpace.S200}`,
});

// 48px, a step folds' Avatar sizes don't have.
export const AvatarButton = style({
  selectors: {
    '&&': { width: toRem(48), height: toRem(48) },
    'button&': { cursor: 'pointer' },
    'button&:hover': { filter: 'brightness(0.85)' },
  },
});

export const Id = style({
  color: forgeColor.Text.Secondary,
});

export const Section = style({
  padding: `0 ${forgeSpace.S300} ${forgeSpace.S300}`,
});

// Rows sit flush with the card's edges like a menu's.
export const Rows = style({
  padding: forgeSpace.S100,
});

// folds' Critical menu item is a pale pink on dark; the danger rows are the plain red.
export const Danger = style({
  selectors: { '&&': { color: color.Critical.Main } },
});

export const Badge = style({
  display: 'inline-flex',
  alignItems: 'center',
  gap: forgeSpace.S100,
  height: toRem(28),
  padding: `0 ${forgeSpace.S200}`,
  borderRadius: forgeRadius.control,
  border: `${config.borderWidth.B300} solid ${color.Surface.ContainerLine}`,
  color: forgeColor.Text.Secondary,
  ...forgeType.caption,
});

export const Notice = style({
  color: forgeColor.Text.Secondary,
});

// A line of its own between two hairlines or groups of rows.
export const NoticeBlock = style({
  padding: `${forgeSpace.S200} ${forgeSpace.S300} 0`,
  color: forgeColor.Text.Secondary,
});

// A row or button a thumb can hit.
export const TouchRow = style({
  '@media': { '(pointer: coarse)': { selectors: { '&&': { minHeight: toRem(44) } } } },
});

export const Volume = style({
  display: 'grid',
  gap: forgeSpace.S100,
  padding: `${forgeSpace.S100} ${forgeSpace.S200} ${forgeSpace.S200}`,
  ...forgeType.caption,
  color: forgeColor.Text.Secondary,
});

export const VolumeValue = style({
  minWidth: toRem(38),
  fontVariantNumeric: 'tabular-nums',
  textAlign: 'right',
  color: color.Surface.OnContainer,
});

export const Confirm = style({
  padding: forgeSpace.S300,
});
