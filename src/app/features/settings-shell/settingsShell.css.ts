import { globalStyle, style } from '@vanilla-extract/css';
import { color, config, toRem } from 'folds';
import { forgeColor } from '../forge-theme/forgeColor.css';
import { foldsClasses } from '../forge-theme/foldsClasses';
import {
  forgeInset,
  forgeMotion,
  forgeRadius,
  forgeSpace,
  forgeType,
  forgeZ,
} from '../forge-theme/tokens';
import { narrowQuery as narrow } from './narrow';

// The settings window (docs/design-direction.md, "Settings"): a bar of sections drawn as an icon
// over its name, the open one pressed in, and one column of titled groups with hairlines between
// rows. On a phone the bar becomes a list and each section its own page.

const ember = forgeColor.Ember.Main;
const hairline = `1px solid ${color.Surface.ContainerLine}`;
const gutter = forgeSpace.S700;
const phoneGutter = forgeSpace.S400;
const touch = toRem(44);

export const Shell = style({
  display: 'flex',
  flexDirection: 'column',
  minWidth: 0,
  flexGrow: 1,
  minHeight: 0,
  backgroundColor: color.Surface.Container,
  color: color.Surface.OnContainer,
});

globalStyle(`*:has(> ${Shell})`, {
  width: `min(${toRem(1000)}, 94.5vw)`,
  maxWidth: 'none',
  height: `min(${toRem(760)}, 91dvh)`,
  maxHeight: 'none',
  borderRadius: forgeRadius.card,
  '@media': {
    [narrow]: { width: '100vw', height: '100dvh', borderRadius: 0 },
  },
});

export const Bar = style({ flexShrink: 0, borderBottom: hairline });

export const BarTop = style({
  display: 'flex',
  alignItems: 'center',
  flexWrap: 'wrap',
  gap: forgeSpace.S300,
  padding: `${forgeSpace.S400} ${forgeSpace.S400} ${forgeSpace.S300} ${gutter}`,
  '@media': {
    [narrow]: {
      gap: forgeSpace.S200,
      padding: `${forgeSpace.S200} ${forgeSpace.S200} ${forgeSpace.S200} ${phoneGutter}`,
      selectors: { '&:has(> button:first-child)': { paddingLeft: forgeSpace.S200 } },
    },
  },
});

export const Title = style({ flex: '1 1 0', minWidth: 0, ...forgeType.title });

export const Search = style({
  display: 'flex',
  alignItems: 'center',
  gap: forgeSpace.S200,
  width: toRem(260),
  height: toRem(34),
  padding: `0 ${forgeSpace.S300}`,
  borderRadius: forgeRadius.control,
  backgroundColor: color.SurfaceVariant.Container,
  boxShadow: forgeInset(color.Secondary.ContainerLine),
  color: forgeColor.Text.Secondary,
  selectors: {
    '&:hover': { boxShadow: forgeInset(forgeColor.Text.Faint) },
    '&:focus-within': { boxShadow: forgeInset(ember, 2), color: color.Surface.OnContainer },
  },
  '@media': {
    [narrow]: { order: 1, width: '100%', height: touch, marginRight: forgeSpace.S200 },
  },
});

// The box around it shows focus instead (Search's ember ring).
// The search's clear: a small X inside the field, only while something is typed.
export const SearchClear = style({
  flexShrink: 0,
  display: 'grid',
  placeItems: 'center',
  width: toRem(22),
  height: toRem(22),
  marginRight: `calc(-1 * ${forgeSpace.S100})`,
  padding: 0,
  border: 0,
  borderRadius: forgeRadius.control,
  background: 'transparent',
  color: forgeColor.Text.Secondary,
  cursor: 'pointer',
  '@media': { [narrow]: { width: toRem(32), height: toRem(32) } },
  selectors: {
    '&:hover': {
      color: color.Surface.OnContainer,
      backgroundColor: color.SurfaceVariant.ContainerHover,
    },
  },
});

export const SearchInput = style({
  flexGrow: 1,
  minWidth: 0,
  border: 'none',
  outline: 'none',
  background: 'transparent',
  color: color.Surface.OnContainer,
  font: 'inherit',
  ...forgeType.body,
  selectors: {
    '&::placeholder': { color: forgeColor.Text.Secondary },
    // Our own X replaces the browser's, which looks different in each one.
    '&::-webkit-search-cancel-button': { appearance: 'none' },
    '&:focus-visible': { outline: 'none' },
  },
});

// Every section shows at once. Only a big page zoom in a small window makes the bar scroll.
export const Sections = style({
  display: 'grid',
  gridAutoFlow: 'column',
  gridAutoColumns: 'minmax(max-content, 1fr)',
  gap: toRem(2),
  overflowX: 'auto',
  scrollbarWidth: 'thin',
  scrollbarColor: `${color.SurfaceVariant.ContainerLine} transparent`,
  padding: `0 ${forgeSpace.S500} ${toRem(10)}`,
});

export const Section = style({
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'center',
  gap: toRem(6),
  padding: `${toRem(10)} ${toRem(2)} ${forgeSpace.S200}`,
  outlineOffset: -2,
  border: '1px solid transparent',
  borderRadius: forgeRadius.control,
  background: 'transparent',
  color: forgeColor.Text.Secondary,
  font: 'inherit',
  ...forgeType.caption,
  fontWeight: 600,
  whiteSpace: 'nowrap',
  cursor: 'pointer',
  transition: `background-color ${forgeMotion.fast} ${forgeMotion.easeOut}`,
  selectors: {
    '&:hover': {
      backgroundColor: color.Surface.ContainerHover,
      color: color.Surface.OnContainer,
    },
    '&[aria-selected=true]': {
      backgroundColor: color.Background.Container,
      borderColor: color.Secondary.ContainerLine,
      color: color.Surface.OnContainer,
    },
  },
  '@media': { '(prefers-reduced-motion: reduce)': { transition: 'none' } },
});
globalStyle(`${Section}[aria-selected=true] > svg`, { color: ember });

export const List = style({ display: 'flex', flexDirection: 'column' });
globalStyle(`${List} > ul`, {
  listStyle: 'none',
  margin: 0,
  padding: `${forgeSpace.S200} 0`,
});
globalStyle(`${List} > ul + ul`, { borderTop: hairline });
globalStyle(`${List} button`, {
  display: 'flex',
  alignItems: 'center',
  gap: forgeSpace.S400,
  width: '100%',
  minHeight: toRem(48),
  padding: `0 ${forgeSpace.S100}`,
  border: 0,
  borderRadius: forgeRadius.control,
  background: 'transparent',
  color: 'inherit',
  font: 'inherit',
  ...forgeType.body,
  fontWeight: 600,
  textAlign: 'left',
  cursor: 'pointer',
});
globalStyle(`${List} button:hover`, { backgroundColor: color.Surface.ContainerHover });
globalStyle(`${List} button > span`, { flexGrow: 1 });
globalStyle(`${List} button > svg`, { flexShrink: 0, color: forgeColor.Text.Secondary });
export const ListLogout = style({});
globalStyle(`${List} .${ListLogout}, ${List} .${ListLogout} > svg`, {
  color: color.Critical.Main,
});

export const Main = style({
  position: 'relative',
  flexGrow: 1,
  minHeight: 0,
  display: 'flex',
});

export const Body = style({
  flex: '1 1 0',
  minWidth: 0,
  overflowY: 'auto',
  scrollbarWidth: 'thin',
  scrollbarColor: `${color.SurfaceVariant.ContainerLine} transparent`,
  padding: `${forgeSpace.S600} ${gutter} ${forgeSpace.S700}`,
  '@media': {
    [narrow]: { padding: `${forgeSpace.S300} ${phoneGutter} ${forgeSpace.S600}` },
  },
});

export const SubView = style({
  position: 'absolute',
  inset: 0,
  display: 'flex',
  backgroundColor: color.Surface.Container,
});

export const Page = style({ display: 'flex', flexDirection: 'column', gap: forgeSpace.S600 });
export const PageName = style({ ...forgeType.title, margin: 0 });
globalStyle(`${Body}[data-searching=true] > section:not([data-search-hidden]) ~ section`, {
  marginTop: forgeSpace.S800,
});

export const Empty = style({
  padding: forgeSpace.S700,
  textAlign: 'center',
  color: forgeColor.Text.Secondary,
});

export const Group = style({ display: 'flex', flexDirection: 'column', minWidth: 0 });
export const GroupTitle = style({
  ...forgeType.heading,
  margin: `0 0 ${forgeSpace.S100}`,
});
export const GroupHint = style({
  ...forgeType.bodySm,
  margin: 0,
  color: forgeColor.Text.Secondary,
});

// A setting: its name and a line about it on the left, its control on the right.
export const Row = style({
  display: 'flex',
  flexDirection: 'column',
  justifyContent: 'center',
  gap: forgeSpace.S300,
  minWidth: 0,
  minHeight: toRem(52),
  padding: `${forgeSpace.S300} 0`,
  selectors: {
    '&:not([data-search-hidden]) ~ &': { borderTop: hairline },
    // Marked to be removed, until it's saved or undone.
    '&[data-tone=danger]': { color: color.Critical.Main },
  },
});
globalStyle(`${Shell} [data-search-hidden]`, { display: 'none !important' });

globalStyle(`${Row} > div:has(> div)`, { columnGap: forgeSpace.S500 });
globalStyle(`${Row} > div > div:has(> p)`, { flex: '1 1 0', minWidth: 0, gap: toRem(2) });
globalStyle(`${Row} > div > div > p:first-child`, { ...forgeType.body, fontWeight: 600 });
globalStyle(`${Row} > div > div > p + p`, {
  ...forgeType.bodySm,
  color: forgeColor.Text.Secondary,
  opacity: 1,
});

// A text field as a row's control: on the right beside its label, the whole row on a phone.
export const Field = style({
  width: toRem(300),
  maxWidth: '100%',
  '@media': { [narrow]: { width: '100%' } },
});

// A field with its button (add a word, block someone).
export const FieldForm = style([Field, { display: 'flex', gap: forgeSpace.S200 }]);
globalStyle(`${FieldForm} > :first-child`, { flex: '1 1 0', minWidth: 0 });

// Two buttons side by side as a row's control.
export const Actions = style({ display: 'flex', flexWrap: 'wrap', gap: forgeSpace.S200 });

globalStyle(`${Shell} textarea`, { resize: 'vertical' });

// Controls that need more room than half a phone go under their label.
const wide = `:is(.${Field}, .${FieldForm}, .${Actions}, [role=radiogroup])`;
globalStyle(`${Row} > div:has(> div ${wide}), ${Row} > div:has(> div > ${wide})`, {
  '@media': { [narrow]: { flexWrap: 'wrap', rowGap: forgeSpace.S200 } },
});
globalStyle(`${Row} > div > div:last-child:has(${wide})`, {
  '@media': { [narrow]: { flexBasis: '100%' } },
});
// A wrapper between the row and the field (an error line under it) would otherwise take only the
// width of its content, and a field at 100% of that collapses to a few letters.
globalStyle(`${Row} > div > div:last-child > :has(${wide})`, {
  '@media': { [narrow]: { flexGrow: 1, minWidth: 0 } },
});
globalStyle(`${Row} > div:has(> div ${wide}) > div:has(> p)`, {
  '@media': { [narrow]: { flexBasis: '60%' } },
});
globalStyle(`${Row} input[type=range]`, { '@media': { [narrow]: { minHeight: touch } } });
globalStyle(`${Row} [role=radiogroup]`, { '@media': { [narrow]: { width: '100%' } } });
globalStyle(`${Row} [role=radio]`, {
  '@media': { [narrow]: { flexGrow: 1, height: touch } },
});
globalStyle(
  `${Shell} :is(.${foldsClasses.Button.base}, .${foldsClasses.IconButton.base}, .${foldsClasses.Input.base})`,
  { '@media': { [narrow]: { minHeight: touch } } }
);
globalStyle(`${Shell} .${foldsClasses.IconButton.base}`, {
  '@media': { [narrow]: { minWidth: touch } },
});
// The switch keeps its size; its tap area grows to 44px.
globalStyle(`${Row} [role=switch]`, { position: 'relative' });
globalStyle(`${Row} [role=switch]::before`, {
  content: '""',
  position: 'absolute',
  inset: `calc((100% - ${touch}) / 2) calc((100% - ${touch}) / 2)`,
});

// The bar shown at the foot of the window while something typed isn't saved yet.
export const SaveBar = style({
  display: 'flex',
  alignItems: 'center',
  flexWrap: 'wrap',
  gap: config.space.S200,
  flexShrink: 0,
  padding: `${forgeSpace.S300} ${gutter}`,
  borderTop: hairline,
  backgroundColor: color.Background.Container,
  '@media': { [narrow]: { padding: `${forgeSpace.S300} ${phoneGutter}` } },
});

// A section with choices of its own to apply keeps the bar in view while it's on screen.
globalStyle(`${Body} .${SaveBar}`, {
  position: 'sticky',
  bottom: 0,
  zIndex: forgeZ.sticky,
  padding: forgeSpace.S300,
  border: hairline,
  borderRadius: forgeRadius.card,
});

export const SaveBarText = style({ flexGrow: 1, color: forgeColor.Text.Secondary });

export const SaveBarActions = style({
  display: 'flex',
  gap: config.space.S200,
  marginLeft: 'auto',
});
