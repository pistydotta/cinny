import { style } from '@vanilla-extract/css';
import { color, toRem } from 'folds';
import { forgeColor } from '../../forge-theme/forgeColor.css';
import {
  forgeInset,
  forgeMotion,
  forgeRadius,
  forgeSpace,
  forgeType,
} from '../../forge-theme/tokens';

// The admin lists: a list on the left and the chosen item on the right, in one bordered panel
// (docs/design-direction.md, "Admin"). Below 700px of panel, the list alone, with the chosen
// item drawn over it.
const NARROW = '(max-width: 700px)';

export const Frame = style({ containerType: 'inline-size' });

export const Panel = style({
  display: 'grid',
  gridTemplateColumns: `minmax(${toRem(240)}, 2fr) 3fr`,
  minHeight: toRem(440),
  borderRadius: forgeRadius.card,
  backgroundColor: color.Surface.Container,
  boxShadow: forgeInset(color.Surface.ContainerLine),
  overflow: 'hidden',
  '@container': { [NARROW]: { gridTemplateColumns: '1fr', minHeight: 0 } },
});

export const ListColumn = style({
  display: 'flex',
  flexDirection: 'column',
  minWidth: 0,
  borderRight: `1px solid ${color.Surface.ContainerLine}`,
  '@container': {
    [NARROW]: {
      borderRight: 'none',
      selectors: { [`${Panel}[data-open=true] &`]: { display: 'none' } },
    },
  },
});

export const Search = style({
  padding: forgeSpace.S300,
  borderBottom: `1px solid ${color.Surface.ContainerLine}`,
});

// Tall lists scroll inside the panel, so the details stay beside the search.
export const Rows = style({
  maxHeight: toRem(560),
  overflowY: 'auto',
  '@container': { [NARROW]: { maxHeight: 'none' } },
});

export const Row = style({
  display: 'flex',
  alignItems: 'center',
  gap: forgeSpace.S300,
  width: '100%',
  minHeight: toRem(48),
  padding: `${forgeSpace.S100} ${forgeSpace.S300}`,
  border: 0,
  borderBottom: `1px solid ${color.Surface.ContainerLine}`,
  background: 'transparent',
  color: color.Surface.OnContainer,
  font: 'inherit',
  textAlign: 'left',
  cursor: 'pointer',
  transition: `background-color ${forgeMotion.fast} ${forgeMotion.easeOut}`,
  selectors: {
    '&:hover': { backgroundColor: color.Surface.ContainerHover },
    '&[aria-current=true]': {
      backgroundColor: color.Surface.ContainerActive,
      boxShadow: `inset 2px 0 0 ${forgeColor.Ember.Main}`,
    },
    '&[data-gone=true]': { color: forgeColor.Text.Faint },
  },
});

export const Who = style({ display: 'flex', flexDirection: 'column', minWidth: 0, flexGrow: 1 });

export const Name = style({
  ...forgeType.bodySm,
  fontWeight: 600,
  overflow: 'hidden',
  textOverflow: 'ellipsis',
  whiteSpace: 'nowrap',
});

export const Meta = style({
  ...forgeType.caption,
  fontWeight: 400,
  color: forgeColor.Text.Secondary,
  overflow: 'hidden',
  textOverflow: 'ellipsis',
  whiteSpace: 'nowrap',
});

export const Note = style({
  ...forgeType.bodySm,
  padding: forgeSpace.S400,
  color: forgeColor.Text.Secondary,
});

export const Details = style({
  display: 'flex',
  flexDirection: 'column',
  gap: forgeSpace.S500,
  minWidth: 0,
  padding: forgeSpace.S500,
  '@container': {
    [NARROW]: {
      padding: forgeSpace.S400,
      selectors: { [`${Panel}:not([data-open=true]) &`]: { display: 'none' } },
    },
  },
});

// Only when the details cover the list.
export const Back = style({
  display: 'none',
  alignSelf: 'flex-start',
  '@container': { [NARROW]: { display: 'inline-flex' } },
});

export const Person = style({
  display: 'flex',
  alignItems: 'center',
  gap: forgeSpace.S300,
  minWidth: 0,
});

export const PersonName = style({
  ...forgeType.heading,
  overflow: 'hidden',
  textOverflow: 'ellipsis',
  whiteSpace: 'nowrap',
});

export const Tags = style({ display: 'flex', flexWrap: 'wrap', gap: forgeSpace.S100 });

export const Tag = style({
  ...forgeType.caption,
  padding: `0 ${forgeSpace.S200}`,
  borderRadius: forgeRadius.control,
  boxShadow: forgeInset(color.Surface.ContainerLine),
  color: forgeColor.Text.Secondary,
  selectors: {
    '&[data-tone=danger]': {
      color: color.Critical.Main,
      boxShadow: forgeInset(color.Critical.ContainerLine),
    },
  },
});

export const Group = style({ display: 'flex', flexDirection: 'column', gap: forgeSpace.S200 });

export const GroupTitle = style({
  ...forgeType.overline,
  margin: 0,
  color: forgeColor.Text.Secondary,
  textTransform: 'uppercase',
});

export const GroupRows = style({
  borderRadius: forgeRadius.card,
  boxShadow: forgeInset(color.Surface.ContainerLine),
});

// Label and hint on the left, the control on the right, hairlines between rows.
export const DetailRow = style({
  display: 'flex',
  flexWrap: 'wrap',
  alignItems: 'center',
  justifyContent: 'space-between',
  gap: forgeSpace.S300,
  padding: forgeSpace.S300,
  selectors: { '& + &': { borderTop: `1px solid ${color.Surface.ContainerLine}` } },
});

export const RowLabel = style({
  display: 'flex',
  flexDirection: 'column',
  gap: toRem(2),
  flex: `1 1 ${toRem(180)}`,
  minWidth: 0,
});

export const Label = style({ ...forgeType.bodySm, fontWeight: 600 });

export const Hint = style({
  ...forgeType.caption,
  fontWeight: 400,
  color: forgeColor.Text.Secondary,
});

export const Value = style({ ...forgeType.bodySm, color: forgeColor.Text.Secondary });

export const Danger = style({ color: color.Critical.Main });

// Login details to hand over: what was typed, so it reads as plain text to copy.
export const Credentials = style({
  ...forgeType.bodySm,
  margin: 0,
  padding: forgeSpace.S300,
  borderRadius: forgeRadius.control,
  backgroundColor: color.SurfaceVariant.Container,
  boxShadow: forgeInset(color.SurfaceVariant.ContainerLine),
  whiteSpace: 'pre-wrap',
  wordBreak: 'break-all',
});

export const Empty = style({
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'center',
  justifyContent: 'center',
  gap: forgeSpace.S200,
  flexGrow: 1,
  padding: forgeSpace.S600,
  textAlign: 'center',
  color: forgeColor.Text.Secondary,
});

export const EmptyTitle = style({ ...forgeType.heading, color: color.Surface.OnContainer });

export const SectionHead = style({
  display: 'flex',
  alignItems: 'flex-end',
  justifyContent: 'space-between',
  gap: forgeSpace.S300,
  flexWrap: 'wrap',
});

// A row that stacks its parts (a feedback message, its picture, its buttons).
export const Item = style({
  display: 'flex',
  flexDirection: 'column',
  gap: forgeSpace.S200,
  padding: forgeSpace.S300,
  selectors: { '& + &': { borderTop: `1px solid ${color.Surface.ContainerLine}` } },
});
