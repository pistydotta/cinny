import { globalStyle, style } from '@vanilla-extract/css';
import { color, config, toRem } from 'folds';
import { forgeInset, forgeRadius } from '../forge-theme/tokens';
import { forgeColor } from '../forge-theme/forgeColor.css';

// One item of a CardList, with a hairline above all but the first.
export const CardRow = style({
  display: 'flex',
  flexDirection: 'column',
  padding: `${config.space.S300} ${config.space.S400}`,
});
globalStyle(`${CardRow} + ${CardRow}`, {
  borderTop: `1px solid ${color.SurfaceVariant.ContainerLine}`,
});

// An app in Aplicativos disponíveis: a card of its own, since the tiles sit side by side.
export const AppTile = style({
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'center',
  gap: config.space.S300,
  padding: config.space.S400,
  border: `1px solid ${color.SurfaceVariant.ContainerLine}`,
  borderRadius: forgeRadius.card,
  backgroundColor: color.SurfaceVariant.Container,
  color: color.SurfaceVariant.OnContainer,
});

export const LiveRow = style({ minWidth: 0 });

export const LiveIcon = style({ color: forgeColor.Ember.Main, flexShrink: 0 });

// The room name is the button: the whole text block opens the room.
export const LiveName = style({
  minWidth: 0,
  padding: 0,
  border: 0,
  background: 'none',
  color: 'inherit',
  font: 'inherit',
  textAlign: 'left',
  cursor: 'pointer',
});
globalStyle(`${LiveName}:hover > :first-child`, { textDecoration: 'underline' });

// Back to your seat, join or watch: a small secondary button at the row's end.
export const TableAction = style({
  flexShrink: 0,
  height: toRem(28),
  padding: `0 ${config.space.S300}`,
  border: 0,
  borderRadius: forgeRadius.control,
  backgroundColor: color.SurfaceVariant.Container,
  color: color.SurfaceVariant.OnContainer,
  boxShadow: forgeInset(color.SurfaceVariant.ContainerLine),
  font: 'inherit',
  fontWeight: 600,
  cursor: 'pointer',
  selectors: { '&:hover': { backgroundColor: color.SurfaceVariant.ContainerHover } },
});

export const LiveEmpty = style({ padding: `${config.space.S200} 0` });

// One line of each entry until the list is opened.
export const NewsLine = style({
  display: '-webkit-box',
  WebkitLineClamp: 1,
  WebkitBoxOrient: 'vertical',
  overflow: 'hidden',
});

export const NewsMore = style({
  alignSelf: 'flex-start',
  padding: `${config.space.S100} 0`,
  border: 0,
  background: 'none',
  color: forgeColor.Ember.Main,
  font: 'inherit',
  cursor: 'pointer',
  selectors: { '&:hover': { textDecoration: 'underline' } },
});

// Visão geral in two columns: what's going on and the news on the left, what to set up and the
// apps on the right. One column below 900px: the setup first, the apps last.
const oneColumn = '(max-width: 900px)';
export const Columns = style({
  display: 'grid',
  gridTemplateColumns: `minmax(0, 1fr) ${toRem(340)}`,
  gap: config.space.S700,
  alignItems: 'start',
  '@media': {
    [oneColumn]: { display: 'flex', flexDirection: 'column', gap: config.space.S600 },
  },
});
export const Column = style({
  display: 'flex',
  flexDirection: 'column',
  gap: config.space.S600,
  minWidth: 0,
  '@media': { [oneColumn]: { display: 'contents' } },
});
export const SideColumn = style({});
globalStyle(`${SideColumn} > :first-child`, { '@media': { [oneColumn]: { order: -1 } } });

export const AppLogo = style({
  width: toRem(20),
  height: toRem(20),
  flexShrink: 0,
  selectors: { '&[data-soon=true]': { opacity: 0.5 } },
});
