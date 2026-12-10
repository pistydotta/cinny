import { globalStyle, style } from '@vanilla-extract/css';
import { color, config, toRem } from 'folds';
import { forgeColor } from '../forge-theme/forgeColor.css';
import { forgeRadius, forgeSpace, forgeType } from '../forge-theme/tokens';
import * as kit from '../forge-theme/pageKit.css';

// The panel keeps its overflow so a drop line can reach past its edge while reordering.
export const Panel = style({
  selectors: { [`${kit.Panel}&`]: { overflow: 'visible' } },
});

// A room: one 36px line, and a second one with who's there when it has a call.
export const Row = style({
  position: 'relative',
  selectors: {
    [`${kit.Row}&`]: {
      flexDirection: 'column',
      alignItems: 'stretch',
      gap: 0,
      minHeight: 0,
      padding: 0,
    },
    '&:first-child': {
      borderTopLeftRadius: forgeRadius.card,
      borderTopRightRadius: forgeRadius.card,
    },
    '&:last-child': {
      borderBottomLeftRadius: forgeRadius.card,
      borderBottomRightRadius: forgeRadius.card,
    },
    '&[data-dragging=true]': { opacity: config.opacity.Disabled },
    '&[draggable=true]': { cursor: 'grab' },
    '&[draggable=true][data-openable=true]': { cursor: 'pointer' },
  },
});

export const Line = style({
  display: 'flex',
  alignItems: 'center',
  gap: forgeSpace.S200,
  height: toRem(36),
  padding: `0 ${forgeSpace.S200} 0 ${forgeSpace.S300}`,
  minWidth: 0,
});

export const Kind = style({ color: forgeColor.Text.Secondary, flexShrink: 0 });

export const Name = style({
  ...forgeType.body,
  fontWeight: 600,
  flexShrink: 0,
  maxWidth: '60%',
  overflow: 'hidden',
  textOverflow: 'ellipsis',
  whiteSpace: 'nowrap',
});

export const Topic = style({
  ...forgeType.bodySm,
  flexGrow: 1,
  minWidth: 0,
  color: forgeColor.Text.Faint,
  overflow: 'hidden',
  textOverflow: 'ellipsis',
  whiteSpace: 'nowrap',
});

export const Count = style({
  ...forgeType.caption,
  display: 'flex',
  alignItems: 'center',
  gap: forgeSpace.S100,
  flexShrink: 0,
  color: forgeColor.Text.Faint,
});

export const Placeholder = style({
  flexGrow: 1,
  maxWidth: toRem(120),
  height: config.lineHeight.T200,
  borderRadius: config.radii.R300,
  backgroundColor: color.Secondary.Container,
});

// The menu stays out of the way until the row is pointed at, focused, or the menu is open.
// Screens without a pointer that hovers always show it.
export const Menu = style({
  display: 'flex',
  flexShrink: 0,
  '@media': {
    '(hover: hover)': { opacity: 0 },
  },
});

globalStyle(`${Row}:hover ${Menu}, ${Row}:focus-within ${Menu}`, { opacity: 1 });
globalStyle(`${Menu}:has([aria-pressed=true])`, { opacity: 1 });

export const Call = style({
  display: 'flex',
  flexWrap: 'wrap',
  gap: `${forgeSpace.S100} ${forgeSpace.S300}`,
  margin: 0,
  padding: `0 ${forgeSpace.S300} ${forgeSpace.S200} ${toRem(40)}`,
  listStyle: 'none',
});

export const CallPerson = style({
  ...forgeType.caption,
  display: 'flex',
  alignItems: 'center',
  gap: forgeSpace.S100,
  minWidth: 0,
  maxWidth: toRem(180),
  color: forgeColor.Text.Secondary,
});

export const CallName = style({
  overflow: 'hidden',
  textOverflow: 'ellipsis',
  whiteSpace: 'nowrap',
});
