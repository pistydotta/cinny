import { globalStyle, style } from '@vanilla-extract/css';
import { color, toRem } from 'folds';
import { forgeColor } from '../../forge-theme/forgeColor.css';
import { foldsClasses } from '../../forge-theme/foldsClasses';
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

// Admin is a page of its own: the header with the sections as tabs, then the open section.
export const AdminPage = style({
  width: '100%',
  maxWidth: toRem(1200),
  margin: '0 auto',
  display: 'flex',
  flexDirection: 'column',
  gap: forgeSpace.S400,
});
// The header's action spot, filled by the open section (Criar conta, Criar webhook).
export const ActionSlot = style({ display: 'flex', gap: forgeSpace.S200 });
globalStyle(`${ActionSlot}:empty`, { display: 'none' });

export const Layout = style({
  display: 'flex',
  flexDirection: 'column',
  gap: forgeSpace.S400,
  minWidth: 0,
  '@media': { '(max-width:700px)': { gap: forgeSpace.S300 } },
});

export const Frame = style({ containerType: 'inline-size' });

export const ServerIdentity = style({
  display: 'flex',
  alignItems: 'center',
  gap: forgeSpace.S200,
  minWidth: 0,
  flex: '1 1 8.5rem',
});

export const ServerSections = style({ minWidth: 0 });
globalStyle(`${ServerSections} [role=radiogroup]`, { flexWrap: 'wrap', maxWidth: '100%' });
globalStyle(`${Layout} ${ServerSections} [role=radiogroup] [role=radio]`, {
  flexGrow: 1,
  minHeight: toRem(36),
  '@media': { '(max-width:700px)': { minHeight: toRem(44) } },
  '@container': { '(max-width: 370px)': { paddingInline: forgeSpace.S100, minWidth: 0 } },
});
export const ServerDetails = style({});
globalStyle(`${ServerDetails} > *`, { flexShrink: 0 });
globalStyle(`${ServerDetails} .${foldsClasses.Button.base}, ${ServerDetails} select`, {
  '@media': { '(max-width:700px)': { minHeight: toRem(44) } },
});

export const Panel = style({
  display: 'grid',
  gridTemplateColumns: `minmax(${toRem(296)}, 2fr) minmax(0, 3fr)`,
  gridTemplateRows: 'minmax(0,1fr)',
  // What the window leaves under the page's header and this section's own controls.
  height: `max(${toRem(420)}, calc(100dvh - ${toRem(250)}))`,
  borderRadius: forgeRadius.card,
  backgroundColor: color.Surface.Container,
  boxShadow: forgeInset(color.Surface.ContainerLine),
  overflow: 'hidden',
  '@container': {
    [NARROW]: { gridTemplateColumns: 'minmax(0, 1fr)', gridTemplateRows: 'auto', height: 'auto' },
  },
});

export const ListColumn = style({
  display: 'flex',
  flexDirection: 'column',
  minWidth: 0,
  minHeight: 0,
  borderRight: `1px solid ${color.Surface.ContainerLine}`,
  '@container': {
    [NARROW]: {
      borderRight: 'none',
      selectors: { [`${Panel}[data-open=true] &`]: { display: 'none' } },
    },
  },
});

export const Search = style({
  display: 'grid',
  gap: forgeSpace.S200,
  padding: forgeSpace.S300,
  borderBottom: `1px solid ${color.Surface.ContainerLine}`,
});

// Contas: the search, the filter and the order above the panel. Wraps under 700px.
export const Toolbar = style({
  display: 'flex',
  flexWrap: 'wrap',
  alignItems: 'center',
  gap: forgeSpace.S200,
});
export const ToolbarSearch = style({ flex: `1 1 ${toRem(220)}`, minWidth: 0 });
globalStyle(`${Toolbar} [role=radiogroup]`, {
  flexWrap: 'wrap',
  '@media': {
    '(max-width:700px)': {
      display: 'grid',
      gridTemplateColumns: 'repeat(3, minmax(0,1fr))',
      width: '100%',
    },
  },
});
globalStyle(`${Toolbar} [role=radio]`, {
  '@media': { '(max-width:700px)': { minHeight: toRem(44), paddingInline: forgeSpace.S100 } },
});
globalStyle(`${Toolbar} > span`, {
  '@media': { '(max-width:700px)': { flex: '1 1 100%' } },
});
globalStyle(`${Toolbar} > span select`, {
  '@media': { '(max-width:700px)': { width: '100%', height: toRem(44) } },
});

// The filter and order beside the search on a wide screen; one Filtros button on a phone.
export const WideFilters = style({
  display: 'contents',
  '@media': { '(max-width:700px)': { display: 'none' } },
});
export const FiltersButton = style({
  selectors: { '&&': { display: 'none' } },
  '@media': { '(max-width:700px)': { selectors: { '&&': { display: 'inline-flex' } } } },
});
// Inside the Filtros sheet: the choices stacked, full width.
export const FilterSheet = style({
  display: 'flex',
  flexDirection: 'column',
  gap: forgeSpace.S300,
});
globalStyle(`${FilterSheet} [role=radiogroup]`, {
  display: 'grid',
  gridTemplateColumns: 'repeat(2, minmax(0,1fr))',
});
globalStyle(`${FilterSheet} [role=radio]`, { minHeight: toRem(44) });
globalStyle(`${FilterSheet} > span, ${FilterSheet} select`, { width: '100%' });
globalStyle(`${FilterSheet} select`, { height: toRem(44) });

// "12 of 40", over the list.
export const Count = style({
  ...forgeType.caption,
  color: forgeColor.Text.Secondary,
  padding: `${forgeSpace.S200} ${forgeSpace.S300}`,
  borderBottom: `1px solid ${color.Surface.ContainerLine}`,
});

export const Clear = style({
  border: 0,
  display: 'grid',
  placeItems: 'center',
  background: 'transparent',
  color: 'inherit',
  cursor: 'pointer',
  padding: forgeSpace.S100,
});
export const Filter = style({
  display: 'flex',
  justifyContent: 'space-between',
  gap: forgeSpace.S100,
  alignItems: 'center',
  color: forgeColor.Text.Secondary,
  ...forgeType.bodySm,
});
globalStyle(`${Filter} select`, {
  ...forgeType.bodySm,
  fontWeight: 600,
  borderRadius: forgeRadius.control,
  padding: forgeSpace.S200,
  backgroundColor: color.Surface.Container,
  border: `1px solid ${color.SurfaceVariant.ContainerLine}`,
  color: color.Surface.OnContainer,
  cursor: 'pointer',
  maxWidth: '72%',
});
export const State = style({
  ...forgeType.caption,
  display: 'inline-flex',
  alignItems: 'center',
  gap: forgeSpace.S100,
  color: forgeColor.Text.Secondary,
  // Red is for errors and danger: a locked account or a paused webhook is a state, said by its icon.
  selectors: {
    '&[data-state=locked]': { color: color.Surface.OnContainer },
    '&[data-state=off]': { color: forgeColor.Text.Faint },
  },
});
export const Intro = style({ ...forgeType.body, maxWidth: toRem(300) });
// Tall lists scroll inside the panel, so the details stay beside the search.
export const Rows = style({
  flex: 1,
  minHeight: 0,
  scrollbarWidth: 'thin',
  scrollbarColor: `${forgeColor.Text.Faint} transparent`,
  overflowY: 'auto',
  // On a phone the list goes on with the page instead of scrolling in a box of its own.
  '@container': { [NARROW]: { flex: '0 1 auto', overflowY: 'visible' } },
});

export const Row = style({
  display: 'flex',
  alignItems: 'center',
  gap: forgeSpace.S300,
  width: '100%',
  minHeight: toRem(60),
  outlineOffset: -3,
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

globalStyle(`${Row} > svg`, { flexShrink: 0, color: forgeColor.Text.Faint });
export const Who = style({ display: 'flex', flexDirection: 'column', minWidth: 0, flexGrow: 1 });

export const Name = style({
  ...forgeType.body,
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
  textAlign: 'center',
});

export const Details = style({
  minHeight: 0,
  overflowY: 'auto',
  scrollbarWidth: 'thin',
  scrollbarColor: `${forgeColor.Text.Faint} transparent`,
  display: 'flex',
  flexDirection: 'column',
  gap: forgeSpace.S400,
  minWidth: 0,
  padding: forgeSpace.S500,
  '@container': {
    [NARROW]: {
      padding: forgeSpace.S400,
      selectors: { [`${Panel}:not([data-open=true]) &`]: { display: 'none' } },
    },
  },
});

// A long details pane scrolls; its parts keep their height instead of being squeezed.
globalStyle(`${Details} > *`, { flexShrink: 0 });

// A dropdown in a dialog's form: as wide and tall as the fields around it.
export const FormSelect = style({ display: 'flex', minWidth: 0 });
globalStyle(`${FormSelect} > span, ${FormSelect} select`, { width: '100%' });
globalStyle(`${FormSelect} select`, { height: toRem(40) });

// Only when the details cover the list.
export const Back = style({
  selectors: { '&&': { display: 'none' } },
  alignSelf: 'flex-start',
  '@container': { [NARROW]: { selectors: { '&&': { display: 'inline-flex' } } } },
});

export const Person = style({
  display: 'flex',
  alignItems: 'center',
  gap: forgeSpace.S300,
  minWidth: 0,
});

export const PersonName = style({
  ...forgeType.title,
  overflow: 'hidden',
  textOverflow: 'ellipsis',
  whiteSpace: 'nowrap',
});

globalStyle(`${Person} .${Meta}`, {
  ...forgeType.bodySm,
  whiteSpace: 'normal',
  overflowWrap: 'anywhere',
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
  ...forgeType.heading,
  margin: 0,
});

export const GroupRows = style({
  borderRadius: forgeRadius.card,
  boxShadow: forgeInset(color.Surface.ContainerLine),
});

globalStyle(`${Details} .${GroupRows}`, { boxShadow: 'none' });
// Label and hint on the left, the control on the right, hairlines between rows.
export const DetailRow = style({
  display: 'flex',
  flexWrap: 'wrap',
  alignItems: 'center',
  justifyContent: 'space-between',
  gap: forgeSpace.S300,
  padding: `${forgeSpace.S300} 0`,
  selectors: { '& + &': { borderTop: `1px solid ${color.Surface.ContainerLine}` } },
});

export const RowLabel = style({
  display: 'flex',
  flexDirection: 'column',
  gap: toRem(2),
  flex: `1 1 ${toRem(155)}`,
  minWidth: 0,
});

export const Label = style({ ...forgeType.body, fontWeight: 600 });

export const Hint = style({
  ...forgeType.bodySm,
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
  backgroundColor: color.SurfaceVariant.Container,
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

// A feedback item's top line: who and what on the left, Done and ⋯ on the right.
export const ItemHead = style({
  display: 'flex',
  alignItems: 'flex-start',
  justifyContent: 'space-between',
  gap: forgeSpace.S300,
  minWidth: 0,
});
export const ItemActions = style({ display: 'flex', gap: forgeSpace.S100, flexShrink: 0 });

// A row that stacks its parts (a feedback message, its picture, its buttons).
export const Item = style({
  display: 'flex',
  flexDirection: 'column',
  gap: forgeSpace.S200,
  padding: forgeSpace.S300,
  selectors: { '& + &': { borderTop: `1px solid ${color.Surface.ContainerLine}` } },
});

// A row over the panel (the toolbar, a line of explanation) leaves the panel less height.
export const Lead = style({});
globalStyle(`${Lead} + ${Frame} > ${Panel}`, {
  height: `max(${toRem(420)}, calc(100dvh - ${toRem(330)}))`,
});
// In a stacked item the label's flex size (meant for rows) would become its height.
globalStyle(`${Item} > ${RowLabel}`, { flex: 'none' });
