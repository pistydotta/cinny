import { globalStyle, style } from '@vanilla-extract/css';
import { color, config, toRem } from 'folds';
import { PageContent, PageContentCenter, PageHeader } from '../../components/page/style.css';
import { SequenceCard } from '../../components/sequence-card/style.css';
import { forgeColor } from '../forge-theme/forgeColor.css';
import { SectionHeading } from '../settings/styles.css';
import { foldsClasses } from '../forge-theme/foldsClasses';
import { forgeInset, forgeRadius, forgeSpace, forgeType } from '../forge-theme/tokens';

// The settings dialog (docs/design-direction.md, "Settings"): tabs across the top, and each tab
// made of titled groups with hairlines between rows. The tabs are
// upstream pages, so the groups are drawn from their markup here instead of in each page.

const ember = forgeColor.Ember.Main;
const hairline = `1px solid ${color.Surface.ContainerLine}`;

const phone = '(max-width: 640px)';
const gutter = 'clamp(16px, 3vw, 48px)';

export const Shell = style({
  display: 'flex',
  flexDirection: 'column',
  minWidth: 0,
  flexGrow: 1,
  minHeight: 0,
  backgroundColor: color.Surface.Container,
  color: color.Surface.OnContainer,
});

export const Bar = style({
  flexShrink: 0,
  borderBottom: hairline,
  padding: `0 ${gutter}`,
});

export const BarTop = style({
  display: 'flex',
  alignItems: 'center',
  flexWrap: 'wrap',
  gap: config.space.S200,
  paddingTop: 'clamp(16px, 3.2vh, 32px)',
  paddingBottom: forgeSpace.S400,
  '@media': { [phone]: { paddingTop: forgeSpace.S200, paddingBottom: forgeSpace.S100 } },
});

export const Search = style({
  display: 'flex',
  alignItems: 'center',
  gap: config.space.S200,
  marginRight: forgeSpace.S500,
  width: toRem(408),
  maxWidth: '45%',
  height: 'clamp(40px, 5vh, 52px)',
  padding: `0 ${config.space.S300}`,
  borderRadius: forgeRadius.control,
  border: hairline,
  backgroundColor: color.SurfaceVariant.Container,
  color: forgeColor.Text.Secondary,
  selectors: {
    '&:focus-within': { borderColor: ember, color: color.Surface.OnContainer },
  },
  '@media': {
    [phone]: { order: 1, width: '100%', maxWidth: 'none', margin: 0 },
  },
});

export const Title = style({
  flexGrow: 1,
  ...forgeType.display,
  fontSize: 'clamp(1.75rem, 2.75vw, 2.5rem)',
  lineHeight: 1.2,
  letterSpacing: '-0.01em',
  fontWeight: 750,
  '@media': { [phone]: { ...forgeType.title } },
});

// The box around it shows focus instead (Search's ember border).
export const SearchInput = style({
  flexGrow: 1,
  minWidth: 0,
  border: 'none',
  outline: 'none',
  background: 'transparent',
  color: color.Surface.OnContainer,
  font: 'inherit',
  ...forgeType.body,
  fontSize: 'clamp(0.9375rem, 1.32vw, 1.1875rem)',
  lineHeight: 1.4,
  selectors: {
    '&::placeholder': { color: forgeColor.Text.Secondary },
    '&:focus-visible': { outline: 'none' },
  },
});

export const TabBar = style({
  display: 'flex',
  alignItems: 'center',
});

export const Arrows = style({
  display: 'flex',
  flexShrink: 0,
  borderLeft: hairline,
  paddingLeft: forgeSpace.S100,
});

export const Arrow = style({
  display: 'grid',
  placeItems: 'center',
  width: toRem(36),
  height: toRem(36),
  border: 0,
  borderRadius: forgeRadius.control,
  background: 'transparent',
  color: 'inherit',
  cursor: 'pointer',
  selectors: {
    '&:hover:not(:disabled)': { backgroundColor: color.Surface.ContainerHover },
    '&:disabled': { opacity: config.opacity.P300, cursor: 'default' },
  },
});

export const Tabs = style({
  display: 'flex',
  flex: '1 1 0',
  minWidth: 0,
  gap: forgeSpace.S100,
  justifyContent: 'space-between',
  overflowX: 'auto',
  overscrollBehaviorX: 'contain',
  scrollbarWidth: 'none',
  '@media': { '(pointer: fine)': { selectors: { '&:has(+ div)': { scrollbarWidth: 'thin' } } } },
  scrollbarColor: `${color.SurfaceVariant.ContainerLine} transparent`,
});

export const Tab = style({
  flexShrink: 0,
  display: 'flex',
  gap: forgeSpace.S200,
  alignItems: 'center',
  padding: 'clamp(12px, 1.8vh, 20px) clamp(8px, calc(1.5vw - 7px), 16px)',
  outlineOffset: -2,
  border: 'none',
  borderBottom: '3px solid transparent',
  background: 'transparent',
  color: forgeColor.Text.Secondary,
  font: 'inherit',
  ...forgeType.body,
  fontSize: 'clamp(0.9375rem, 1.24vw, 1.125rem)',
  lineHeight: 1.4,
  fontWeight: config.fontWeight.W600,
  cursor: 'pointer',
  transition: 'color 120ms ease',
  selectors: {
    '&:hover': { color: color.Surface.OnContainer },
    '&[aria-selected=true]': {
      color: ember,
      borderBottomColor: ember,
    },
  },
  '@media': { '(prefers-reduced-motion: reduce)': { transition: 'none' } },
});

export const Body = style({
  minWidth: 0,
  display: 'flex',
  flexGrow: 1,
  minHeight: 0,
});

export const Empty = style({
  padding: config.space.S700,
  textAlign: 'center',
  color: forgeColor.Text.Secondary,
});

// The bar a tab with typed fields shows at its foot while something isn't saved yet.
export const SaveBar = style({
  display: 'flex',
  alignItems: 'center',
  flexWrap: 'wrap',
  gap: config.space.S200,
  flexShrink: 0,
  padding: `${config.space.S300} ${gutter}`,
  borderTop: hairline,
  backgroundColor: color.Background.Container,
  '@media': {
    '(max-width: 760px)': { padding: `${config.space.S300} ${config.space.S400}` },
  },
});

export const SaveBarText = style({
  flexGrow: 1,
  color: forgeColor.Text.Secondary,
});

export const SaveBarActions = style({
  display: 'flex',
  gap: config.space.S200,
  marginLeft: 'auto',
});

// A text field as a row's control: on the right beside its label, the whole row on a phone.
export const Field = style({
  width: `clamp(${toRem(200)}, 25vw, ${toRem(328)})`,
  maxWidth: '100%',
  '@media': {
    '(max-width: 760px)': { width: '100%' },
  },
});

// The pages bring their own header (title and close), which the bar above already shows. An
// image pack opened from Emojis keeps its header, since its back button lives there; it is the
// only one with the `balance` variant.
const balanced = PageHeader({ balance: true, outlined: false })
  .split(' ')
  .filter((name) => !PageHeader({ outlined: false }).split(' ').includes(name))
  .map((name) => `.${name}`)
  .join('');
globalStyle(`${Body} > div > header:not(${balanced})`, { display: 'none' });

globalStyle(`${Body} .${PageContent}`, {
  padding: `clamp(20px, 3.6vh, 40px) ${gutter} ${forgeSpace.S600}`,
});
// Pages centre their content in a 964px column; the modal is the column here, so fill it.
globalStyle(`${Body} .${PageContentCenter}`, { maxWidth: 'none' });

// The recipe's first class is its base, shared by every row whatever its variants.
export const rowSelector = `.${SequenceCard().split(' ')[0]}`;
const seq = rowSelector;

// A group: its title (and a line on what it's for), then its rows. PageContent is a composed
// class ("own reset"); the stylesheet resolves that, the DOM query in the shell needs the
// page's own class alone.
export const sectionSelector = `.${
  PageContent.split(' ')[0]
} div:has(> ${seq}):has(.${SectionHeading})`;
const section = `${Body} ${sectionSelector}`;
const title = `${section} > :first-child:not(${seq})`;

globalStyle(section, { gap: 0 });

globalStyle(title, {
  marginBottom: forgeSpace.S200,
  color: color.Surface.OnContainer,
});
// Some titles come in a box with a badge beside them, which stays on the right.
globalStyle(`${section} > div:first-child:has(> .${SectionHeading})`, { alignItems: 'flex-end' });

// Sections use the page surface, with a single rule between adjacent visible rows.
const row = `${section} > ${seq}`;
globalStyle(row, {
  backgroundColor: 'transparent',
  border: 0,
  borderRadius: 0,
  padding: 'clamp(16px, 2vh, 22px) 0',
});
globalStyle(`${row}:not([data-search-hidden]) ~ ${seq}`, { borderTop: hairline });
// Rows inside rows (a device's details, a pack's emojis) are part of their row.
globalStyle(`${Body} ${seq} ${seq}`, {
  backgroundColor: 'transparent',
  border: 'none',
  borderRadius: 0,
  padding: 0,
});

globalStyle(`${Body} [data-search-hidden]`, { display: 'none !important' });

// Only the tab strip scrolls sideways. Narrow groups stack controls that need more room.
export const narrow = '(max-width: 760px)';
globalStyle(`${row} > div:has(> div + div)`, {
  flexWrap: 'wrap',
  alignItems: 'center',
});
globalStyle(`${row} > div > div:last-child`, { maxWidth: '100%', overflowWrap: 'anywhere' });
globalStyle(`${row} > div > div:has(> p):not(:last-child)`, {
  flexBasis: 'min(130px, 34%)',
  overflowWrap: 'anywhere',
});
globalStyle(`${row} > div > div:last-child:has(.${Field})`, {
  '@media': { [narrow]: { flexBasis: '100%' } },
});
globalStyle(`${row} > div > div:not(:last-child) > p:first-of-type`, {
  ...forgeType.body,
  fontWeight: 600,
  '@media': { '(min-width: 1100px)': { ...forgeType.heading, fontWeight: 600 } },
});
globalStyle(`${row} > div > div > p + p`, {
  ...forgeType.bodySm,
  color: forgeColor.Text.Secondary,
  opacity: 1,
  '@media': { '(min-width: 1100px)': { ...forgeType.body } },
});
globalStyle(`${Body} .${PageContent}`, {
  '@media': { [narrow]: { padding: forgeSpace.S400 } },
});

export const Columns = style({
  display: 'grid',
  gridTemplateColumns: 'minmax(0, 1fr)',
  alignItems: 'start',
  gap: forgeSpace.S600,
  '@media': {
    '(min-width: 1000px)': {
      gridTemplateColumns: 'repeat(2, minmax(0, 1fr))',
      columnGap: 'clamp(40px, 5vw, 80px)',
    },
  },
});

export const Column = style({
  display: 'flex',
  flexDirection: 'column',
  gap: forgeSpace.S600,
  minWidth: 0,
});
globalStyle(`${Column}:not(:has(> :not([data-search-hidden])))`, { display: 'none' });
globalStyle(`${Columns} > *`, { minWidth: 0 });
globalStyle(`${Columns} > .${SaveBar}`, { gridColumn: '1 / -1', position: 'sticky', bottom: 0 });

globalStyle(`${Body} [role=radiogroup]`, { borderRadius: forgeRadius.settings });
globalStyle(`${Body} [role=radiogroup] [role=radio]`, {
  borderRadius: forgeRadius.card,
  minHeight: toRem(32),
});
globalStyle(`${row} > div > div:last-child:has(a + a)`, {
  '@media': { '(max-width: 1199px)': { flexBasis: '100%' } },
});
globalStyle(`${row} > div > div:last-child:has([role=radiogroup])`, {
  '@media': { [phone]: { flexBasis: '100%' } },
});
// The 8px radius applies only to controls in Settings.
globalStyle(`${Shell} :is(.${foldsClasses.Button.base}, .${foldsClasses.IconButton.base})`, {
  borderRadius: forgeRadius.settings,
});
const fields = `${Shell} :is(.${Bar}, .${Body}) :is(.${foldsClasses.Input.base}, .${foldsClasses.TextArea.base}, .${Search})`;
globalStyle(fields, {
  borderRadius: forgeRadius.settings,
  backgroundColor: color.SurfaceVariant.Container,
  boxShadow: forgeInset(color.Secondary.ContainerLine),
});
globalStyle(`${Shell} .${Bar} .${Search}`, {
  border: 0,
});
globalStyle(`${Shell} textarea`, { resize: 'vertical' });
globalStyle(`${Body} .${Field}:has(textarea), ${Body} textarea.${Field}`, {
  minHeight: toRem(92),
  resize: 'none',
});
globalStyle(`${Body} .${Field} textarea`, { resize: 'none' });
globalStyle(`${fields}:hover`, { boxShadow: forgeInset(forgeColor.Text.Faint) });
globalStyle(`${fields}:focus-within`, { boxShadow: forgeInset(ember, 2) });

globalStyle(`*:has(> ${Shell})`, {
  width: `min(${toRem(1440)}, 94.5vw)`,
  maxWidth: 'none',
  height: `min(${toRem(1024)}, 91dvh)`,
  maxHeight: 'none',
  borderRadius: forgeRadius.settings,
  '@media': {
    [narrow]: { width: '100vw', height: '100dvh', borderRadius: 0 },
  },
});
