import { globalStyle, style } from '@vanilla-extract/css';
import { color, toRem } from 'folds';
import { forgeColor } from '../../forge-theme/forgeColor.css';
import { forgeType, forgeSpace as space, forgeRadius, forgeTint } from '../../forge-theme/tokens';
import { Field } from '../../settings-shell/settingsShell.css';

const small = '(max-width: 760px)';
const line = `1px solid ${color.SurfaceVariant.ContainerLine}`;
const muted = forgeColor.Text.Secondary;
const bodySize = `clamp(${forgeType.heading.fontSize}, 1.4vw, ${forgeType.title.fontSize})`;
const button = style({
  display: 'inline-flex',
  alignItems: 'center',
  justifyContent: 'center',
  gap: space.S300,
  padding: `${space.S300} ${space.S600}`,
  border: '1px solid',
  borderRadius: forgeRadius.settings,
  background: 'transparent',
  font: 'inherit',
  fontSize: 'clamp(1rem, 1.5vw, 1.375rem)',
  lineHeight: 1.35,
  fontWeight: 600,
  cursor: 'pointer',
  '@media': { [small]: { padding: `${space.S200} ${space.S400}`, minHeight: toRem(44) } },
});

export const Profile = style({
  display: 'flex',
  alignItems: 'center',
  gap: 'clamp(20px, 2.3vw, 36px)',
  paddingBlock: 'clamp(0px, 1.2vh, 12px) clamp(24px, 3.8vh, 40px)',
  borderBottom: `1px solid ${color.Secondary.ContainerLine}`,
  '@media': {
    [small]: { display: 'grid', gridTemplateColumns: 'auto minmax(0, 1fr)', gap: space.S400 },
  },
});
export const Picture = style({
  vars: { '--profile-size': 'clamp(112px, min(13vw, 19vh), 192px)' },
  selectors: {
    '&&': { width: 'var(--profile-size)', height: 'var(--profile-size)', flexShrink: 0 },
  },
  '@media': { [small]: { vars: { '--profile-size': 'clamp(64px, 19vw, 96px)' } } },
});
export const Initials = style({
  fontSize: 'calc(var(--profile-size) * 0.36)',
  fontWeight: 700,
  letterSpacing: '-0.04em',
});
export const Identity = style({
  display: 'flex',
  flexDirection: 'column',
  gap: space.S200,
  flex: '1 1 0',
  minWidth: 0,
  overflowWrap: 'anywhere',
  fontSize: `clamp(${forgeType.heading.fontSize}, 1.55vw, 1.5rem)`,
  lineHeight: 1.4,
  color: muted,
  '@media': { [small]: { gap: space.S100, ...forgeType.body } },
});
export const Name = style({
  margin: 0,
  color: color.Surface.OnContainer,
  fontSize: 'clamp(1.75rem, 3vw, 2.75rem)',
  lineHeight: 1.16,
  fontWeight: 750,
  letterSpacing: '-0.01em',
  '@media': { [small]: { ...forgeType.title } },
});
export const Id = style({
  display: 'flex',
  alignItems: 'center',
  gap: space.S200,
  '@media': { [small]: { gap: 0, ...forgeType.bodySm } },
  fontWeight: 500,
});
globalStyle(`${Id} > button`, { flexShrink: 0, color: color.Surface.OnContainer });
export const Bio = style({ margin: 0, whiteSpace: 'pre-wrap' });
export const Edit = style([
  button,
  {
    color: color.Primary.OnMain,
    backgroundColor: color.Primary.Main,
    borderColor: forgeTint(forgeColor.Ember.Main, 65),
    padding: `${space.S400} ${space.S700}`,
    ':hover': { backgroundColor: color.Primary.MainHover },
    '@media': { [small]: { gridColumn: '1 / -1', padding: space.S300 } },
  },
]);
export const Editor = style({
  display: 'grid',
  gap: space.S500,
  gridTemplateColumns: 'minmax(0, 2fr) minmax(0, 3fr)',
  width: '100%',
  gridColumn: '1 / -1',
  alignItems: 'start',
  '@media': { [small]: { gridTemplateColumns: 'minmax(0, 1fr)' } },
});
globalStyle(`${Editor} > div`, { flexWrap: 'wrap', gap: space.S200 });
globalStyle(`${Editor} > div:first-child`, {
  gridColumn: '1 / -1',
  borderBottom: line,
  paddingBottom: space.S400,
});
globalStyle(`${Editor} > div:not(:first-child)`, {
  flexDirection: 'column',
  alignItems: 'stretch',
});
globalStyle(`${Editor} > div:not(:first-child) > div:first-child`, {
  flexDirection: 'row',
  justifyContent: 'space-between',
  alignItems: 'center',
});
globalStyle(`${Editor} > div > div > p span`, { ...forgeType.heading, fontWeight: 600 });
globalStyle(`${Editor} .${Field}`, { width: '100%' });
export const Access = style({ paddingTop: 'clamp(24px, 3.6vh, 40px)' });
export const AccessTitle = style({
  ...forgeType.display,
  fontWeight: 700,
  letterSpacing: '-0.02em',
  margin: `0 0 ${space.S200}`,
  '@media': { [small]: { ...forgeType.title } },
});
export const AccessRow = style({
  display: 'grid',
  gridTemplateColumns: 'clamp(44px, 5vw, 76px) minmax(0, 1fr) auto',
  alignItems: 'center',
  columnGap: space.S700,
  rowGap: space.S400,
  paddingBlock: 'clamp(16px, 2.4vh, 26px)',
  borderBottom: line,
  '@media': { [small]: { gridTemplateColumns: 'auto minmax(0, 1fr)', columnGap: space.S300 } },
});
export const Symbol = style({
  width: 'clamp(24px, 2.6vw, 38px)',
  height: 'auto',
  justifySelf: 'center',
});
export const Detail = style({
  fontSize: bodySize,
  lineHeight: 1.45,
  color: muted,
  overflowWrap: 'anywhere',
  '@media': { [small]: { ...forgeType.body } },
});
globalStyle(`${Detail} > :is(h3, p)`, { margin: 0 });
globalStyle(`${Detail} > h3`, {
  fontSize: '1.1em',
  fontWeight: 650,
  color: color.Surface.OnContainer,
});
export const Outline = style([
  button,
  {
    alignSelf: 'center',
    color: 'inherit',
    borderColor: forgeColor.Text.Faint,
    ':hover': {
      backgroundColor: color.Surface.ContainerHover,
      borderColor: color.Surface.OnContainer,
    },
    '@media': { [small]: { gridColumn: '2', justifySelf: 'start' } },
  },
]);
globalStyle(`${Editor} > .${Outline}`, { gridColumn: '1 / -1', justifySelf: 'end' });
export const PasswordForm = style({
  gridColumn: '2 / -1',
  width: 'min(100%, 44rem)',
  '@media': { [small]: { gridColumn: '1 / -1' } },
});
export const Logout = style([
  button,
  {
    marginBlock: 'clamp(24px, 5.6vh, 60px) 8px',
    '@media': { '(max-height: 800px)': { marginBlock: '24px 0' } },
    color: color.Critical.Main,
    ':hover': { backgroundColor: forgeTint(color.Critical.Main, 10) },
  },
]);
