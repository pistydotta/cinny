import { globalStyle, style } from '@vanilla-extract/css';
import { color, config, toRem } from 'folds';
import { forgeColor } from '../forge-theme/forgeColor.css';
import * as kit from '../forge-theme/pageKit.css';
import { forgeFont, forgeSpace, forgeType, forgeMotion, forgeRadius } from '../forge-theme/tokens';

const STACKED = 'screen and (max-width: 900px)';

const PHONE = 'screen and (max-width: 600px)';
const line = `1px solid ${color.Surface.ContainerLine}`;

export const Content = style({
  maxWidth: toRem(1280),
  padding: `${forgeSpace.S600} clamp(${forgeSpace.S400}, 3vw, ${forgeSpace.S800}) ${toRem(100)}`,
  margin: '0 auto',
  display: 'flex',
  flexDirection: 'column',
  gap: forgeSpace.S600,
  overflowWrap: 'anywhere',
  '@media': {
    [PHONE]: {
      padding: `${forgeSpace.S300} 0 ${forgeSpace.S900} ${forgeSpace.S400}`,
      gap: forgeSpace.S400,
    },
  },
});

export const Header = style({});
globalStyle(`${Header} .${kit.Tab}`, {
  height: toRem(48),
  marginBottom: 0,
  gap: forgeSpace.S200,
  paddingInline: forgeSpace.S100,
  '@media': { [PHONE]: { height: toRem(40), paddingInline: 0 } },
});
globalStyle(`${Header} .${kit.Tab}[aria-selected=true]`, { color: forgeColor.Ember.Main });
globalStyle(`${Header} .${kit.ToolbarEnd}`, {
  '@media': { [PHONE]: { flexBasis: '100%', order: -1, paddingBottom: 0 } },
});
export const Search = style({
  width: toRem(320),
  maxWidth: '100%',
  '@media': { [PHONE]: { width: '100%' } },
});

export const Layout = style({
  display: 'grid',
  gridTemplateColumns: `minmax(0, 1fr) clamp(${toRem(324)}, 30vw, ${toRem(384)})`,
  gap: `clamp(${forgeSpace.S500}, 3vw, ${forgeSpace.S800})`,
  alignItems: 'start',
  '@media': { [STACKED]: { gridTemplateColumns: 'minmax(0, 1fr)' } },
});

export const List = style({
  display: 'flex',
  flexDirection: 'column',
  gap: forgeSpace.S600,
  minWidth: 0,
  gridArea: '1 / 1',
  '@media': { [STACKED]: { gridArea: 'auto' } },
});

globalStyle(`${List} .${kit.SectionLabel}`, { color: forgeColor.Text.Secondary });

export const Aside = style({
  display: 'flex',
  flexDirection: 'column',
  minWidth: 0,
  paddingLeft: `clamp(${forgeSpace.S500}, 2.5vw, ${forgeSpace.S700})`,
  borderLeft: line,
  '@media': { [STACKED]: { borderLeft: 0, padding: 0 } },
});

export const Shortcuts = style({
  display: 'none',
  '@media': {
    [STACKED]: { display: 'grid', gridTemplateColumns: '1fr 1fr', gap: forgeSpace.S200 },
  },
});
export const Panel = style({
  minWidth: 0,
  display: 'flex',
  flexDirection: 'column',
  gap: forgeSpace.S500,
  selectors: {
    '& + &': { marginTop: forgeSpace.S600, borderTop: line, paddingTop: forgeSpace.S600 },
  },
  '@media': {
    [STACKED]: {
      selectors: {
        '&[data-open=false]': { display: 'none' },
        '&[data-open=true]': {
          paddingBlock: forgeSpace.S500,
          marginTop: 0,
          borderTop: 0,
          borderBottom: line,
        },
      },
    },
  },
});

export const Box = style({
  display: 'flex',
  flexDirection: 'column',
  gap: forgeSpace.S300,
  minWidth: 0,
});
export const BoxTitle = style({
  ...forgeType.title,
  margin: 0,
  display: 'flex',
  alignItems: 'center',
  gap: forgeSpace.S300,
});
globalStyle(`${BoxTitle} svg`, { color: forgeColor.Ember.Main, flexShrink: 0 });
export const BoxLine = style({ ...forgeType.body, margin: 0, color: forgeColor.Text.Secondary });
export const Options = style({
  display: 'grid',
  gridTemplateColumns: 'repeat(auto-fit,minmax(min(100%, 8rem),1fr))',
  gap: forgeSpace.S300,
});
globalStyle(`${Options} .${kit.Field}`, { flexDirection: 'column', alignItems: 'stretch' });
globalStyle(`${Options} .${kit.Select}`, { height: toRem(40), width: '100%', ...forgeType.body });
globalStyle(`${Options} .${kit.FieldLabel}`, { ...forgeType.bodySm, fontWeight: 600 });

export const Identity = style({
  display: 'flex',
  flexWrap: 'wrap',
  columnGap: forgeSpace.S200,
  alignItems: 'baseline',
});
export const MyId = style({
  display: 'flex',
  alignItems: 'center',
  gap: forgeSpace.S200,
  ...forgeType.bodySm,
  color: forgeColor.Text.Secondary,
});
globalStyle(`${MyId} strong`, {
  color: color.Surface.OnContainer,
  minWidth: 0,
  marginLeft: 'auto',
  userSelect: 'text',
});
export const Initial = style({ ...forgeType.heading });
export const Who = style({
  display: 'flex',
  flexDirection: 'column',
  flexGrow: 1,
  minWidth: 0,
  textAlign: 'left',
});

export const Name = style({
  ...forgeType.heading,
  fontWeight: 600,
  overflow: 'hidden',
  textOverflow: 'ellipsis',
  whiteSpace: 'nowrap',
});

export const Detail = style({
  ...forgeType.bodySm,
  color: forgeColor.Text.Secondary,
  overflow: 'hidden',
  textOverflow: 'ellipsis',
  whiteSpace: 'nowrap',
});

// A friend's row is a button that opens the chat.
export const Activity = style({
  display: 'flex',
  alignItems: 'center',
  gap: forgeSpace.S100,
  color: forgeColor.Text.Secondary,
});
globalStyle(`${Activity} svg`, { flexShrink: 0, color: forgeColor.Ember.Main });
export const UserId = style({
  ...forgeType.bodySm,
  color: forgeColor.Text.Secondary,
  overflowWrap: 'anywhere',
});
export const FriendButton = style({
  width: '100%',
  border: 0,
  background: 'none',
  transition: `background-color ${forgeMotion.fast} ${forgeMotion.easeOut}`,
  selectors: { '&:focus-visible': { outlineOffset: '-2px' } },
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
export const Wrap = style({ flexWrap: 'wrap', rowGap: forgeSpace.S300 });
globalStyle(`${List} .${kit.Row}`, {
  padding: `${forgeSpace.S300} ${forgeSpace.S400}`,
  '@media': { [PHONE]: { padding: forgeSpace.S300 } },
});
globalStyle(`${FriendButton}:is(:hover,:focus-visible) ${RowIcon}`, {
  color: forgeColor.Ember.Main,
});

export const WrapWho = style({ flex: `1 1 ${toRem(140)}` });

export const Actions = style({
  display: 'flex',
  gap: forgeSpace.S200,
  marginLeft: 'auto',
  '@media': { [PHONE]: { width: '100%' } },
});

globalStyle(`${Actions} button`, { '@media': { [PHONE]: { flex: 1, minHeight: toRem(40) } } });
export const LinkActions = style({ display: 'flex', alignItems: 'center', gap: forgeSpace.S100 });
export const LinkRow = style({ flexWrap: 'wrap' });
globalStyle(`${LinkRow} ${Who}`, { flexBasis: '100%' });
globalStyle(`${LinkRow} ${LinkActions}`, { marginLeft: 'auto' });
globalStyle(`${Aside} .${LinkRow}`, { paddingBlock: forgeSpace.S300, gap: forgeSpace.S200 });
export const Confirm = style({
  display: 'flex',
  flexDirection: 'column',
  gap: forgeSpace.S300,
  width: '100%',
  padding: forgeSpace.S300,
  borderRadius: forgeRadius.control,
  background: color.Surface.Container,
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
  overflowWrap: 'anywhere',
  userSelect: 'text',
});

export const Feedback = style({ ...forgeType.bodySm, margin: 0 });
