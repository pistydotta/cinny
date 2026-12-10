import { globalStyle, style } from '@vanilla-extract/css';
import { color, config, toRem } from 'folds';
import { PageContent, PageContentCenter, PageHeader } from '../../components/page/style.css';
import { SequenceCard } from '../../components/sequence-card/style.css';
import { forgeColor } from '../forge-theme/forgeColor.css';
import { SectionHeading } from '../settings/styles.css';
import { forgeRadius, forgeType } from '../forge-theme/tokens';

// The settings dialog (docs/design-direction.md, "Settings"): tabs across the top, and each tab
// made of titled groups of rows in a bordered panel, hairlines between rows. The tabs are
// upstream pages, so the groups are drawn from their markup here instead of in each page.

const ember = forgeColor.Ember.Main;
const hairline = `1px solid ${color.Surface.ContainerLine}`;

export const Shell = style({
  display: 'flex',
  flexDirection: 'column',
  flexGrow: 1,
  minHeight: 0,
  backgroundColor: color.Surface.Container,
  color: color.Surface.OnContainer,
});

export const Bar = style({
  flexShrink: 0,
  borderBottom: hairline,
  padding: `0 ${config.space.S500}`,
});

export const BarTop = style({
  display: 'flex',
  alignItems: 'center',
  gap: config.space.S300,
  paddingTop: config.space.S400,
  paddingBottom: config.space.S200,
});

export const Search = style({
  display: 'flex',
  alignItems: 'center',
  gap: config.space.S200,
  marginLeft: 'auto',
  width: toRem(220),
  maxWidth: '45%',
  height: toRem(32),
  padding: `0 ${config.space.S300}`,
  borderRadius: forgeRadius.control,
  border: hairline,
  backgroundColor: color.SurfaceVariant.Container,
  color: forgeColor.Text.Faint,
  selectors: {
    '&:focus-within': { borderColor: ember, color: color.Surface.OnContainer },
  },
  '@media': {
    '(max-width: 760px)': { width: 'auto', maxWidth: 'none', flex: '1 1 0', minWidth: 0 },
  },
});

export const Title = style({ flexShrink: 0 });

// The box around it shows focus instead (Search's ember border).
export const SearchInput = style({
  flexGrow: 1,
  minWidth: 0,
  border: 'none',
  outline: 'none',
  background: 'transparent',
  color: color.Surface.OnContainer,
  font: 'inherit',
  ...forgeType.bodySm,
  selectors: {
    '&::placeholder': { color: forgeColor.Text.Faint },
    '&:focus-visible': { outline: 'none' },
  },
});

export const Tabs = style({
  display: 'flex',
  gap: config.space.S500,
  overflowX: 'auto',
  scrollbarWidth: 'none',
});

export const Tab = style({
  flexShrink: 0,
  padding: `${config.space.S200} 0`,
  border: 'none',
  borderBottom: '2px solid transparent',
  background: 'transparent',
  color: forgeColor.Text.Secondary,
  font: 'inherit',
  ...forgeType.bodySm,
  fontWeight: config.fontWeight.W600,
  cursor: 'pointer',
  transition: 'color 120ms ease',
  selectors: {
    '&:hover': { color: color.Surface.OnContainer },
    '&[aria-selected=true]': {
      color: color.Surface.OnContainer,
      borderBottomColor: ember,
    },
  },
  '@media': { '(prefers-reduced-motion: reduce)': { transition: 'none' } },
});

export const Body = style({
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
  padding: `${config.space.S300} ${config.space.S700}`,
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
  width: toRem(280),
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
  padding: `${config.space.S600} ${config.space.S700}`,
});
// Pages centre their content in a 964px column; the modal is the column here, so fill it.
globalStyle(`${Body} .${PageContentCenter}`, { maxWidth: 'none' });

// The recipe's first class is its base, shared by every row whatever its variants.
export const rowSelector = `.${SequenceCard().split(' ')[0]}`;
const seq = rowSelector;

// A group: its title (and a line on what it's for), then its rows. PageContent is a composed
// class ("own reset"); the stylesheet resolves that, the DOM query in the shell needs the
// page's own class alone.
export const sectionSelector = `.${PageContent.split(' ')[0]} > div > div:has(> ${seq})`;
const section = `${Body} ${sectionSelector}`;
const title = `${section} > :first-child:not(${seq})`;

globalStyle(section, { gap: 0 });

globalStyle(title, {
  marginBottom: config.space.S200,
  color: forgeColor.Text.Faint,
});
// Some titles come in a box with a badge beside them, which stays on the right.
globalStyle(`${section} > div:first-child:has(> .${SectionHeading})`, { alignItems: 'flex-end' });

// The rows: one bordered panel, a hairline between neighbours.
const row = `${section} > ${seq}`;
globalStyle(row, {
  backgroundColor: color.SurfaceVariant.Container,
  border: hairline,
  borderTopWidth: 0,
  borderRadius: 0,
  padding: `${config.space.S300} ${config.space.S400}`,
});
globalStyle(`${section} > :not(${seq}) + ${seq}, ${section} > ${seq}:first-child`, {
  borderTopWidth: 1,
  borderTopLeftRadius: forgeRadius.card,
  borderTopRightRadius: forgeRadius.card,
});
globalStyle(`${row}:not(:has(+ ${seq}))`, {
  borderBottomLeftRadius: forgeRadius.card,
  borderBottomRightRadius: forgeRadius.card,
});
// Rows inside rows (a device's details, a pack's emojis) are part of their row.
globalStyle(`${Body} ${seq} ${seq}`, {
  backgroundColor: 'transparent',
  border: 'none',
  borderRadius: 0,
  padding: 0,
});

globalStyle(`${Body} [data-search-hidden]`, { display: 'none !important' });

// On a phone a row's control goes under its label when they don't fit side by side.
export const narrow = '(max-width: 760px)';
globalStyle(`${row} > div:has(> div + div)`, {
  '@media': { [narrow]: { flexWrap: 'wrap' } },
});
// A field (or slider) under its label takes the row's whole width.
globalStyle(`${row} > div > div:last-child:has(.${Field})`, {
  '@media': { [narrow]: { flexBasis: '100%' } },
});
globalStyle(`${Body} .${PageContent}`, {
  '@media': {
    [narrow]: { padding: config.space.S400 },
  },
});

// Settings opens in the shared 500 modal; give it room for a label and a control side by side.
globalStyle(`*:has(> ${Shell})`, {
  width: `min(${toRem(920)}, 94vw)`,
  maxWidth: 'none',
  height: `min(${toRem(820)}, 90vh)`,
  maxHeight: 'none',
});
