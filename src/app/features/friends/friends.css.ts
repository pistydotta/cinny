import { globalStyle, style } from '@vanilla-extract/css';
import { color, config, toRem } from 'folds';
import { forgeColor } from '../forge-theme/forgeColor.css';
import { forgeFont, forgeSpace, forgeType } from '../forge-theme/tokens';

const STACKED = 'screen and (max-width: 900px)';

// The friends on the left, adding and inviting in a column on the right that's always there.
// Under 900px the column moves above the list.
export const Layout = style({
  display: 'grid',
  gridTemplateColumns: `minmax(0, 1fr) ${toRem(300)}`,
  gap: forgeSpace.S500,
  alignItems: 'start',
  '@media': {
    [STACKED]: { gridTemplateColumns: 'minmax(0, 1fr)' },
  },
});

export const List = style({
  display: 'flex',
  flexDirection: 'column',
  gap: forgeSpace.S500,
  minWidth: 0,
});

export const Aside = style({
  display: 'flex',
  flexDirection: 'column',
  gap: forgeSpace.S300,
  minWidth: 0,
  '@media': {
    [STACKED]: { gridRow: 1 },
  },
});

// A titled panel in the column: its title, one line, then its controls.
export const Box = style({
  display: 'flex',
  flexDirection: 'column',
  gap: forgeSpace.S200,
  padding: forgeSpace.S300,
});

export const BoxTitle = style({ ...forgeType.heading, margin: 0 });

export const BoxLine = style({
  ...forgeType.bodySm,
  margin: 0,
  color: forgeColor.Text.Secondary,
});

// On a phone it shares the line with the tabs and takes what's left of it.
export const Search = style({
  width: toRem(220),
  maxWidth: '100%',
  '@media': {
    'screen and (max-width: 600px)': { width: toRem(140), flexGrow: 1 },
  },
});

export const Who = style({
  display: 'flex',
  flexDirection: 'column',
  flexGrow: 1,
  minWidth: 0,
  textAlign: 'left',
});

export const Name = style({
  ...forgeType.body,
  fontWeight: 600,
  overflow: 'hidden',
  textOverflow: 'ellipsis',
  whiteSpace: 'nowrap',
});

export const Detail = style({
  ...forgeType.caption,
  fontWeight: 400,
  color: forgeColor.Text.Secondary,
  overflow: 'hidden',
  textOverflow: 'ellipsis',
  whiteSpace: 'nowrap',
});

// A friend's row is a button that opens the chat.
export const FriendButton = style({
  width: '100%',
  border: 0,
  background: 'none',
  color: 'inherit',
  font: 'inherit',
  textAlign: 'left',
});

// Offline friends read a step back: a faded picture and a grey name (0.9 opacity didn't show).
export const Offline = style({});
globalStyle(`${Offline} > :first-child`, { opacity: config.opacity.Placeholder });
globalStyle(`${Offline} ${Name}`, { color: forgeColor.Text.Secondary });

export const RowIcon = style({ color: forgeColor.Text.Secondary, flexShrink: 0 });

// A row whose buttons, on a narrow screen, and error drop to their own lines under it.
export const Wrap = style({ flexWrap: 'wrap', rowGap: forgeSpace.S100 });

export const WrapWho = style({ flex: `1 1 ${toRem(140)}` });

export const Actions = style({
  display: 'flex',
  gap: forgeSpace.S200,
  marginLeft: 'auto',
});

export const RowError = style({
  ...forgeType.caption,
  flexBasis: '100%',
  margin: 0,
  paddingBottom: forgeSpace.S100,
  color: color.Critical.Main,
});

export const LinkText = style({
  fontFamily: forgeFont.mono,
  ...forgeType.caption,
  overflow: 'hidden',
  textOverflow: 'ellipsis',
  whiteSpace: 'nowrap',
});

export const Feedback = style({ ...forgeType.bodySm, margin: 0 });
