import { globalStyle, style } from '@vanilla-extract/css';
import * as poker from '../poker/table/pokerTable.css';
import { SHORT_SCREEN } from '../ui/shortScreen';
import { game } from '../ui/gameTheme.css';
import { gameButton } from '../ui/gameUi.css';
import { forgeType } from '../../forge-theme/tokens';

/*
 * The felt, seats, avatars and cards reuse the poker table's styles (`pokerTable.css`). These are
 * the parts only Fodinha has: a fan of face-down cards per seat, penalty pips, the trick in the
 * middle and the hand below the table.
 */

// The turn, your own seat and a choice are ember (games kit); gold is for money only.
const ACCENT = game.Accent;

export const PlayArea = style({
  display: 'contents',
  selectors: {
    '&[data-phone="true"]': {
      flex: 1,
      display: 'flex',
      gap: 6,
    },
  },
  flexDirection: 'column',
  '@media': { [SHORT_SCREEN]: { flexDirection: 'row' } },
});

// Outside a phone game the stage follows the original fixed aspect ratio.
export const Wrap = style({
  width: 'min(100%, calc((100vh - 230px) * 1.6))',
  minWidth: 'min(100%, 320px)',
  margin: '0 auto',
  selectors: {
    '&[data-layout="portrait"]': { width: 'min(100%, calc((100vh - 230px) * 0.625))' },
  },
});

export const Fan = style({
  position: 'absolute',
  bottom: 'calc(100% - var(--avatar) * 0.3)',
  left: '50%',
  transform: 'translateX(-50%)',
  display: 'flex',
  zIndex: 0,
  vars: { '--card-w': '4.4cqmin', '--overlap': '-0.3' },
  selectors: {
    '[data-layout="portrait"] &': { vars: { '--card-w': '6.4cqmin' } },
    '&[data-many="true"]': { vars: { '--overlap': '-0.38' } },
  },
});

export const FanCard = style({
  margin: '0 calc(var(--card-w) * var(--overlap))',
});

export const Pips = style({
  display: 'flex',
  justifyContent: 'center',
  gap: '0.5cqmin',
  marginTop: '0.4cqmin',
});

export const Pip = style({
  width: '1.1cqmin',
  height: '1.1cqmin',
  borderRadius: '50%',
  background: 'rgba(255,255,255,0.18)',
  selectors: {
    '&[data-on="true"]': { background: '#ff5d5d', boxShadow: '0 0 0.6cqmin rgba(255,93,93,0.7)' },
    '[data-layout="portrait"] &': { width: '1.6cqmin', height: '1.6cqmin' },
  },
});

export const PlateLine = style({
  fontSize: '1.5cqmin',
  color: 'rgba(255,255,255,0.7)',
  whiteSpace: 'nowrap',
  selectors: {
    '[data-layout="portrait"] &': { fontSize: '2.3cqmin' },
  },
});

export const TrickCard = style({
  position: 'absolute',
  transform: 'translate(-50%, -50%)',
  zIndex: 2,
  vars: { '--card-w': '7.2cqmin' },
  selectors: {
    '[data-layout="portrait"] &': { vars: { '--card-w': '11cqmin' } },
  },
});

export const Center = style({
  position: 'absolute',
  left: '50%',
  top: '47%',
  transform: 'translate(-50%, -50%)',
  zIndex: 5,
  display: 'flex',
  alignItems: 'center',
  gap: '1.4cqmin',
  maxWidth: '38cqw',
  padding: '0.8cqmin 2cqmin',
  borderRadius: '1.6cqmin',
  background: 'rgba(5,12,8,0.55)',
  textAlign: 'center',
  lineHeight: 1.3,
  pointerEvents: 'none',
  selectors: {
    '[data-layout="portrait"] &': {
      maxWidth: '38cqw',
      gap: '1cqmin',
      padding: '0.8cqmin 1.4cqmin',
    },
  },
});

export const Vira = style({
  flexShrink: 0,
  vars: { '--card-w': '5.4cqmin' },
  selectors: {
    '[data-layout="portrait"] &': { vars: { '--card-w': '6.5cqmin' } },
  },
});

export const CenterTitle = style({
  fontSize: '2.1cqmin',
  fontWeight: 800,
  color: game.Ink,
  selectors: {
    '[data-layout="portrait"] &': { fontSize: '3.2cqmin' },
  },
});

export const CenterLine = style({
  fontSize: '1.6cqmin',
  color: 'rgba(255,255,255,0.85)',
  selectors: {
    '[data-layout="portrait"] &': { fontSize: '2.5cqmin' },
  },
});

export const Hand = style({
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'center',
  gap: 12,
  padding: '14px 12px 18px',
  borderRadius: 16,
  border: '1px solid #ffffff1f',
  background: 'rgba(5,8,13,0.55)',
});

export const HandStatus = style({
  fontSize: 15,
  fontWeight: 600,
  textAlign: 'center',
  selectors: {
    '&[data-mine="true"]': { color: ACCENT },
  },
});

export const HandCards = style({
  display: 'flex',
  flexWrap: 'wrap',
  justifyContent: 'center',
  gap: 8,
  vars: { '--card-w': 'clamp(54px, 9vw, 86px)' },
  selectors: {
    // Up to 19 cards with two players: smaller cards keep the hand to a few rows.
    '&[data-many="true"]': { gap: 6, vars: { '--card-w': 'clamp(44px, 6vw, 68px)' } },
  },
});

export const HandCard = style({
  padding: 0,
  border: 0,
  background: 'none',
  borderRadius: 8,
  cursor: 'pointer',
  transition: 'transform 150ms',
  selectors: {
    '&:hover:not(:disabled)': { transform: 'translateY(-8px)' },
    '&:disabled': { cursor: 'default' },
    '&:focus-visible': { outline: `3px solid ${ACCENT}`, outlineOffset: 4 },
  },
});

export const Predictions = style({
  display: 'flex',
  flexWrap: 'wrap',
  justifyContent: 'center',
  gap: 8,
});

// A bet: a square kit button with the number large.
export const PredictButton = style([
  gameButton({ variant: 'secondary', size: 'lg' }),
  { minWidth: 48, padding: 0, ...forgeType.title },
]);

export const Hint = style({ fontSize: 13, color: game.Muted, textAlign: 'center' });

// "Take this seat" under a seat someone left: the main action for a spectator, so wine.
export const TakeSeat = style([
  gameButton({ variant: 'primary', size: 'sm' }),
  {
    position: 'absolute',
    zIndex: 6,
    transform: 'translate(-50%, 140%)',
    whiteSpace: 'nowrap',
  },
]);

const phone = `${PlayArea}[data-phone="true"]`;
globalStyle(`${phone} ${Wrap}`, {
  width: '100%',
  flex: 1,
  minWidth: 0,
  minHeight: 240,
  position: 'relative',
});
globalStyle(`${phone} ${poker.Stage}`, { position: 'absolute', inset: 0, height: '100%' });
globalStyle(`${phone} ${poker.Seat}`, { vars: { '--avatar': 'min(11cqw, 10cqh, 48px)' } });
globalStyle(`${phone} ${poker.Plate}`, {
  width: 'min(22cqw, 90px)',
  minWidth: 0,
  padding: '4px 2px 3px',
});
globalStyle(`${phone} ${poker.PlateName}`, { maxWidth: '100%', fontSize: 11 });
globalStyle(`${phone} ${poker.ActionBadge}`, { top: -9, fontSize: 9 });
globalStyle(`${phone} ${Fan}`, { vars: { '--card-w': 'min(4cqh, 5cqw)' } });
globalStyle(`${phone} ${TrickCard}`, { vars: { '--card-w': 'min(10cqw, 9cqh)' } });
globalStyle(`${phone} ${Center}`, {
  top: '50%',
  padding: 3,
  gap: 4,
  maxWidth: '68cqw',
});
globalStyle(`${phone} ${Vira}`, { vars: { '--card-w': 'min(8cqw, 9cqh)' } });
globalStyle(`${phone} ${Center} > div:last-child`, { minWidth: 0 });
globalStyle(`${phone} ${CenterTitle}, ${phone} ${CenterLine}`, {
  whiteSpace: 'nowrap',
  overflow: 'hidden',
  textOverflow: 'ellipsis',
  fontSize: 'clamp(10px, 2.75cqw, 12px)',
});
globalStyle(`${phone} ${Hand}`, {
  flexShrink: 0,
  justifyContent: 'center',
  gap: 6,
  padding: 6,
  containerType: 'inline-size',
  '@media': { [SHORT_SCREEN]: { width: 'clamp(280px, 48%, 380px)', gap: 4, padding: '4px 6px' } },
});
globalStyle(`${phone} ${HandStatus}`, {
  ...forgeType.bodySm,
  fontWeight: 600,
  lineHeight: '16px',
  maxWidth: '100%',
  overflow: 'hidden',
  textOverflow: 'ellipsis',
});
globalStyle(`${phone} ${Predictions}, ${phone} ${HandCards}`, { gap: 4 });
globalStyle(`${phone} ${PredictButton}`, {
  minWidth: 'min(44px, (100cqw - 24px) / 7)',
  height: 44,
});
globalStyle(`${phone} ${HandCards}`, {
  vars: { '--card-w': 'clamp(44px, (100cqw - 20px) / 6, 58px)' },
});
globalStyle(`${phone} ${HandCards}[data-many="true"]`, {
  vars: { '--card-w': 'min(44px, (100cqw - 24px) / 7)' },
  '@media': { [SHORT_SCREEN]: { gap: 3 } },
});
// The hand is read-only while betting. From 14 cards on, leave room for three rows of bets.
globalStyle(`${phone} ${Hand}[data-predict="true"] ${HandCards}[data-large="true"]`, {
  gap: 2,
  vars: { '--card-w': 'min(29px, (100cqw - 18px) / 10)' },
});
globalStyle(`${phone} ${HandCard}`, {
  '@media': { '(prefers-reduced-motion: reduce)': { transition: 'none' } },
});
