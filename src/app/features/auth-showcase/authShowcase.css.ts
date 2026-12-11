import { globalStyle, keyframes, style } from '@vanilla-extract/css';
import { color, config, toRem } from 'folds';
import { forgeColor } from '../forge-theme/forgeColor.css';
import { forgeMotion, forgeRadius, forgeSpace, forgeType } from '../forge-theme/tokens';

// Wide enough for the login card and the showcase side by side, the card first. Below it the
// page opens like an app: the showcase with its buttons (the welcome step), then the card on its
// own (the form step).
const wide = `screen and (min-width: ${toRem(1000)})`;
const narrow = `screen and (max-width: ${toRem(999.98)})`;
const still = '(prefers-reduced-motion: reduce)';

const line = (strength: number) =>
  `color-mix(in srgb, ${color.Background.OnContainer} ${strength}%, transparent)`;
const ember = (strength: number) =>
  `color-mix(in srgb, ${forgeColor.Ember.Main} ${strength}%, transparent)`;

// How long each picture stays before the next, while nobody has picked one.
const SLIDE_TIME = '6.5s';

export const Stage = style({
  display: 'grid',
  gridTemplateColumns: 'minmax(0, 1fr)',
  justifyItems: 'center',
  gap: forgeSpace.S600,
  width: '100%',
  maxWidth: toRem(460),
  marginTop: 'auto',
  marginBottom: 'auto',
  paddingTop: forgeSpace.S400,
  '@media': {
    [narrow]: {
      selectors: {
        // The showcase fills the screen above its buttons, kept tight so that on a laptop
        // the footer's links fit without scrolling.
        '&[data-step="welcome"]': {
          flexGrow: 1,
          marginTop: 0,
          marginBottom: 0,
          paddingTop: 0,
          gridTemplateRows: '1fr auto',
          gap: 0,
        },
      },
    },
    [wide]: {
      maxWidth: 'none',
      gridTemplateColumns: `${toRem(380)} minmax(0, ${toRem(680)})`,
      justifyContent: 'center',
      alignItems: 'center',
      columnGap: toRem(72),
      paddingTop: 0,
    },
  },
});

// The whole page on wide screens: the stage centered on the screen's height, with the footer
// in the space left under it. An empty space on top grows as much as the footer's, and gives
// way first when the screen is short.
export const Page = style({
  '@media': {
    [wide]: {
      selectors: {
        '&&': { gap: 0 },
        '&::before': { content: '""', flex: '1 1 0' },
      },
    },
  },
});

globalStyle(`${Page} > :last-child`, {
  '@media': { [wide]: { flex: '1 1 0', alignItems: 'flex-end', alignContent: 'flex-end' } },
});

// The card and the safety note under it.
export const Aside = style({
  display: 'grid',
  justifyItems: 'center',
  gap: forgeSpace.S400,
  width: '100%',
  maxWidth: toRem(380),
  '@media': {
    [narrow]: { selectors: { [`${Stage}[data-step="welcome"] &`]: { display: 'none' } } },
  },
});

export const Showcase = style({
  display: 'grid',
  alignContent: 'center',
  gap: forgeSpace.S500,
  width: '100%',
  minWidth: 0,
  color: color.Background.OnContainer,
  '@media': {
    [narrow]: {
      gap: forgeSpace.S400,
      selectors: { [`${Stage}[data-step="form"] &`]: { display: 'none' } },
    },
  },
});

// Only on the phone's first screen, where no card shows the logo.
export const Brand = style({
  ...forgeType.bodySm,
  display: 'flex',
  alignItems: 'center',
  gap: forgeSpace.S300,
  marginBottom: forgeSpace.S100,
  fontWeight: 700,
  '@media': { [wide]: { display: 'none' } },
});

export const Welcome = style({
  position: 'sticky',
  bottom: 0,
  display: 'grid',
  gap: forgeSpace.S300,
  width: '100%',
  paddingTop: forgeSpace.S500,
  paddingBottom: `max(${forgeSpace.S400}, env(safe-area-inset-bottom))`,
  background: `linear-gradient(to bottom, transparent, ${color.Background.Container} ${forgeSpace.S500})`,
  selectors: { [`${Stage}[data-step="form"] &`]: { display: 'none' } },
  '@media': { [wide]: { display: 'none' } },
});

// Thumb-sized on the phone.
export const WelcomeButton = style({
  selectors: { '&&&': { height: toRem(44), borderRadius: forgeRadius.pill } },
});

export const Back = style({
  ...forgeType.bodySm,
  display: 'inline-flex',
  alignItems: 'center',
  justifySelf: 'start',
  gap: forgeSpace.S200,
  minHeight: toRem(44),
  padding: 0,
  border: 'none',
  background: 'transparent',
  color: forgeColor.Text.Secondary,
  fontFamily: 'inherit',
  cursor: 'pointer',
  selectors: {
    '&:hover': { color: color.Background.OnContainer },
    '&:focus-visible': {
      outline: `2px solid ${forgeColor.Ember.Main}`,
      outlineOffset: forgeSpace.S100,
      borderRadius: forgeRadius.control,
    },
  },
  '@media': { [wide]: { display: 'none' } },
});

export const Intro = style({ display: 'grid', gap: forgeSpace.S200 });

export const Title = style({
  ...forgeType.display,
  margin: 0,
  letterSpacing: '-0.01em',
  textWrap: 'balance',
});

export const Body = style({ ...forgeType.body, margin: 0, color: forgeColor.Text.Secondary });

export const Carousel = style({
  display: 'grid',
  gap: forgeSpace.S400,
  position: 'relative',
});

// The pictures sit on a soft ember light.
export const Frame = style({
  position: 'relative',
  aspectRatio: '16 / 10',
  overflow: 'hidden',
  borderRadius: toRem(12),
  border: `1px solid ${line(14)}`,
  background: `radial-gradient(90% 80% at 50% 100%, ${ember(30)}, transparent 70%), ${
    color.Surface.Container
  }`,
  boxShadow: config.shadow.E300,
  // Sideways drags change the picture; up and down still scroll the page.
  touchAction: 'pan-y',
  userSelect: 'none',
});

export const Picture = style({
  position: 'absolute',
  inset: 0,
  display: 'block',
  width: '100%',
  height: '100%',
  objectFit: 'cover',
  objectPosition: 'top left',
  opacity: 0,
  transition: `opacity ${forgeMotion.slow} ease`,
  selectors: { '&[data-active="true"]': { opacity: 1 } },
  '@media': { [still]: { transition: 'none' } },
});

export const Tabs = style({
  display: 'grid',
  gridAutoFlow: 'column',
  // Five tabs on a phone: a long label takes the room it needs from the short ones.
  gridAutoColumns: 'minmax(min-content, 1fr)',
  gap: forgeSpace.S300,
});

export const Tab = style({
  ...forgeType.caption,
  display: 'grid',
  gap: forgeSpace.S200,
  padding: `0 0 ${forgeSpace.S100}`,
  border: 'none',
  background: 'transparent',
  color: forgeColor.Text.Secondary,
  fontFamily: 'inherit',
  textAlign: 'left',
  cursor: 'pointer',
  selectors: {
    '&:hover': { color: color.Background.OnContainer },
    '&[aria-selected="true"]': { color: color.Background.OnContainer, fontWeight: 700 },
    '&:focus-visible': {
      outline: `2px solid ${forgeColor.Ember.Main}`,
      outlineOffset: forgeSpace.S100,
      borderRadius: forgeRadius.control,
    },
  },
});

export const Track = style({
  display: 'block',
  height: toRem(3),
  overflow: 'hidden',
  borderRadius: forgeRadius.pill,
  backgroundColor: line(16),
  selectors: { [`${Tab}:hover &`]: { backgroundColor: line(30) } },
});

const fill = keyframes({ from: { transform: 'scaleX(0)' }, to: { transform: 'scaleX(1)' } });

// The selected picture's bar fills while it is up, then the next one comes. It waits while the
// pointer or the keyboard is on the showcase (a touch leaves :hover stuck, so not there), and
// doesn't run at all for reduced motion.
export const Fill = style({
  display: 'block',
  height: '100%',
  backgroundColor: forgeColor.Ember.Main,
  transformOrigin: 'left',
  selectors: {
    '&[data-auto="true"]': { animation: `${fill} ${SLIDE_TIME} linear forwards` },
    [`${Showcase}:focus-within &`]: { animationPlayState: 'paused' },
  },
  '@media': {
    '(hover: hover)': {
      selectors: { [`${Showcase}:hover &`]: { animationPlayState: 'paused' } },
    },
    [still]: { animation: 'none !important' },
  },
});

export const Caption = style({
  ...forgeType.bodySm,
  margin: 0,
  // Three lines, so the controls above don't jump as captions change.
  minHeight: `calc(3 * ${forgeType.bodySm.lineHeight})`,
  color: forgeColor.Text.Secondary,
  '@media': { [wide]: { minHeight: `calc(2 * ${forgeType.bodySm.lineHeight})` } },
});

export const Features = style({
  ...forgeType.caption,
  display: 'flex',
  flexWrap: 'wrap',
  gap: `${forgeSpace.S200} ${forgeSpace.S500}`,
  margin: 0,
  padding: 0,
  listStyle: 'none',
  color: forgeColor.Text.Secondary,
});

export const Feature = style({
  display: 'inline-flex',
  alignItems: 'center',
  gap: forgeSpace.S200,
});

const cardLine = (strength: number) =>
  `color-mix(in srgb, ${color.Surface.OnContainer} ${strength}%, transparent)`;

export const Safety = style({
  display: 'grid',
  paddingTop: forgeSpace.S300,
  borderTop: `1px solid ${cardLine(12)}`,
  color: color.Surface.OnContainer,
  selectors: {
    // On the page's background, under the showcase, instead of in the card.
    '&[data-place="showcase"]': { borderTopColor: line(12), color: color.Background.OnContainer },
  },
  '@media': {
    [wide]: { selectors: { '&[data-place="card"]': { display: 'none' } } },
    [narrow]: { selectors: { '&[data-place="showcase"]': { display: 'none' } } },
  },
});

export const SafetySummary = style({
  ...forgeType.bodySm,
  display: 'flex',
  alignItems: 'center',
  gap: forgeSpace.S200,
  minHeight: toRem(32),
  listStyle: 'none',
  color: forgeColor.Text.Secondary,
  cursor: 'pointer',
  selectors: {
    '&::-webkit-details-marker': { display: 'none' },
    '&:hover': { color: color.Surface.OnContainer },
    [`${Safety}[open] &`]: { color: color.Surface.OnContainer },
    '&:focus-visible': {
      outline: `2px solid ${forgeColor.Ember.Main}`,
      outlineOffset: forgeSpace.S100,
      borderRadius: forgeRadius.control,
    },
  },
});

export const SafetyTitle = style({ flexGrow: 1, fontWeight: 600 });

export const SafetyChevron = style({
  transition: `transform ${forgeMotion.fast} ease`,
  selectors: { [`${Safety}[open] &`]: { transform: 'rotate(180deg)' } },
  '@media': { [still]: { transition: 'none' } },
});

export const SafetyList = style({
  ...forgeType.bodySm,
  display: 'grid',
  gap: forgeSpace.S200,
  margin: 0,
  padding: `${forgeSpace.S200} 0 0 ${forgeSpace.S500}`,
  color: forgeColor.Text.Secondary,
});
