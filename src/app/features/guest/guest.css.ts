import { globalStyle, style } from '@vanilla-extract/css';
import { color, toRem } from 'folds';
import { forgeColor } from '../forge-theme/forgeColor.css';
import { forgeFont, forgeRadius, forgeSpace, forgeType } from '../forge-theme/tokens';

// The width where the logged-out pages become an app-like single column (authShowcase.css.ts).
const narrow = `screen and (max-width: ${toRem(999.98)})`;
const line = `1px solid ${color.Surface.ContainerLine}`;

export const Form = style({ display: 'grid', gap: forgeSpace.S400 });

export const Intro = style({
  ...forgeType.body,
  margin: 0,
  textAlign: 'center',
  textWrap: 'balance',
});

export const Field = style({ display: 'grid', gap: forgeSpace.S100 });
export const FieldLabel = style({ ...forgeType.bodySm, fontWeight: 600 });
export const Hint = style({
  ...forgeType.bodySm,
  margin: 0,
  color: forgeColor.Text.Secondary,
  overflowWrap: 'anywhere',
});
export const Strong = style({ color: color.Surface.OnContainer, fontWeight: 600 });

// "I have a code" or "Ask to enter", each taking half the card.
export const Ways = style({ display: 'grid' });
globalStyle(`${Ways} [role=radiogroup]`, {
  display: 'grid',
  gridTemplateColumns: 'repeat(2, minmax(0, 1fr))',
});
globalStyle(`${Ways} [role=radio]`, {
  height: 'auto',
  minHeight: toRem(32),
  '@media': { [narrow]: { minHeight: toRem(44) } },
});

// Quadrupled, to outrank the card's own field and button sizes: thumb-sized on the phone.
export const Touch = style({
  '@media': { [narrow]: { selectors: { '&&&&': { minHeight: toRem(44) } } } },
});
export const TouchButton = style({
  '@media': {
    [narrow]: {
      selectors: { '&&&&': { minHeight: toRem(44), borderRadius: forgeRadius.pill } },
    },
  },
});

// A folds button beside the card's own pills.
export const Pill = style({
  selectors: { '&&': { borderRadius: forgeRadius.pill } },
});

export const Back = style({
  display: 'inline-flex',
  alignItems: 'center',
  '@media': { [narrow]: { minHeight: toRem(44) } },
});

// Four big letters, so a wrong one is seen at a glance.
export const Code = style({});
globalStyle(`${Code}${Code} input`, {
  ...forgeType.title,
  fontFamily: forgeFont.mono,
  letterSpacing: '0.4em',
  textTransform: 'uppercase',
});
globalStyle(`${Code}${Code} input::placeholder`, { fontWeight: 400 });

// What being a guest means, in the order it happens.
export const Rules = style({
  ...forgeType.bodySm,
  display: 'grid',
  gap: forgeSpace.S300,
  margin: 0,
  padding: `${forgeSpace.S400} 0 0`,
  borderTop: line,
  listStyle: 'none',
  color: forgeColor.Text.Secondary,
});
export const Rule = style({
  display: 'grid',
  gridTemplateColumns: 'auto minmax(0, 1fr)',
  gap: forgeSpace.S200,
});
globalStyle(`${Rule} > svg`, { marginTop: toRem(1), color: forgeColor.Ember.Main });

export const Notice = style({
  ...forgeType.bodySm,
  padding: forgeSpace.S300,
  borderRadius: forgeRadius.control,
  border: line,
  backgroundColor: color.SurfaceVariant.Container,
  color: color.SurfaceVariant.OnContainer,
  overflowWrap: 'anywhere',
});

// Waiting for an answer, or coming back: a name, what happens now, and what can be done.
export const Status = style({
  display: 'grid',
  justifyItems: 'center',
  gap: forgeSpace.S200,
  textAlign: 'center',
});
export const StatusName = style({ ...forgeType.title, margin: 0, overflowWrap: 'anywhere' });
export const Stack = style({ display: 'grid', gap: forgeSpace.S200 });

export const Quiet = style({
  ...forgeType.bodySm,
  justifySelf: 'center',
  minHeight: toRem(32),
  padding: `0 ${forgeSpace.S200}`,
  border: 0,
  borderRadius: forgeRadius.control,
  background: 'transparent',
  color: forgeColor.Text.Secondary,
  fontFamily: 'inherit',
  textDecoration: 'underline',
  cursor: 'pointer',
  selectors: {
    '&:hover': { color: color.Surface.OnContainer },
    '&:focus-visible': { outline: `2px solid ${forgeColor.Ember.Main}` },
  },
  '@media': { [narrow]: { minHeight: toRem(44) } },
});

// The button on the login card, with its one line of explanation.
export const Entry = style({ display: 'grid', gap: forgeSpace.S200, justifyItems: 'center' });
export const EntryHint = style({
  ...forgeType.caption,
  fontWeight: 400,
  margin: 0,
  color: forgeColor.Text.Secondary,
  textAlign: 'center',
});

// Inside the app: the strip over everything, like the update one.
export const StripLong = style({ '@media': { '(max-width: 750px)': { display: 'none' } } });
export const StripShort = style({
  display: 'none',
  '@media': { '(max-width: 750px)': { display: 'inline' } },
});

// Admin page.
export const CodeRow = style({
  display: 'flex',
  flexWrap: 'wrap',
  alignItems: 'center',
  gap: forgeSpace.S300,
  padding: `${forgeSpace.S300} ${forgeSpace.S400}`,
  selectors: { '& + &': { borderTop: line } },
});
export const BigCode = style({
  ...forgeType.display,
  fontFamily: forgeFont.mono,
  letterSpacing: '0.16em',
});
export const RowText = style({ flex: `1 1 ${toRem(180)}`, minWidth: 0 });
export const RowName = style({ ...forgeType.body, fontWeight: 600, overflowWrap: 'anywhere' });
export const RowButtons = style({ display: 'flex', flexWrap: 'wrap', gap: forgeSpace.S200 });
globalStyle(`${RowButtons} button`, {
  '@media': { '(max-width: 700px)': { minHeight: toRem(44) } },
});

// The card that tells an admin someone is waiting.
export const AlertNote = style({
  display: '-webkit-box',
  WebkitBoxOrient: 'vertical',
  WebkitLineClamp: 2,
  overflow: 'hidden',
  overflowWrap: 'anywhere',
  color: forgeColor.Text.Secondary,
});
export const AlertClose = style({
  minWidth: toRem(32),
  '@media': { '(max-width: 700px)': { minWidth: toRem(44) } },
});
export const GroupHead = style({
  display: 'flex',
  flexWrap: 'wrap',
  alignItems: 'center',
  gap: `${forgeSpace.S200} ${forgeSpace.S400}`,
});
export const Sections = style({ display: 'grid', gap: forgeSpace.S600 });
