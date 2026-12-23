import { globalStyle, style } from '@vanilla-extract/css';
import { game, StageScope } from '../ui/gameTheme.css';
import { gameButton, TopBar } from '../ui/gameUi.css';
import { SHORT_SCREEN } from '../ui/shortScreen';
import { forgeInset, forgeRadius, forgeType, forgeZ } from '../../forge-theme/tokens';

// Fodinha's screen on the games kit: its table is the stage. Chess has its own (games/chess).

const page = {
  width: '100%',
  height: '100%',
  overflowY: 'auto',
  backgroundColor: game.Bg,
} as const;
export const StagePage = style([StageScope, page]);
// The kit's top bar stays put while the page scrolls under it.
globalStyle(`${StagePage} > ${TopBar}`, {
  position: 'sticky',
  top: 0,
  zIndex: forgeZ.sticky,
});
export const Inner = style({
  maxWidth: 1100,
  margin: '0 auto',
  padding: '24px 16px 48px',
  display: 'flex',
  flexDirection: 'column',
  gap: 20,
});
export const Panel = style({
  padding: 20,
  borderRadius: forgeRadius.card,
  backgroundColor: game.Raised,
  boxShadow: forgeInset(game.Line),
  minWidth: 0,
});
export const Muted = style({ color: game.Muted, lineHeight: 1.6, whiteSpace: 'pre-wrap' });
export const Error = style({ color: game.Critical });
export const Table = style({
  borderRadius: 24,
  background: 'radial-gradient(ellipse, #185246, #11352e)',
  border: '6px solid #66442f',
  padding: 24,
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'center',
  gap: 16,
  minHeight: 160,
});
export const Card = style({
  padding: '14px 10px',
  minWidth: 54,
  borderRadius: 8,
  background: '#fff7e8',
  color: '#142033',
  fontSize: 23,
  fontWeight: 800,
  border: '2px solid transparent',
  cursor: 'pointer',
  selectors: {
    '&[data-red="true"]': { color: '#ae2338' },
    '&:disabled': { cursor: 'default', opacity: 0.65 },
    '&:focus-visible': { outline: `3px solid ${game.Accent}`, outlineOffset: 4 },
  },
});
globalStyle(`${Inner} h1, ${Inner} h2, ${Inner} h3, ${Inner} p`, { margin: 0 });
globalStyle(`${Inner} h2`, forgeType.heading);
globalStyle(`${Panel} summary`, { cursor: 'pointer', marginBottom: 12 });

/* ---------- Fodinha's table head ---------- */

// The top bar and, under it, the one bar that says what's happening and what you can do now.
// Both stay on screen while the table scrolls.
export const Head = style({
  position: 'sticky',
  top: 0,
  zIndex: forgeZ.sticky,
  backgroundColor: game.Bg,
});
export const ActionBar = style({
  display: 'flex',
  alignItems: 'center',
  flexWrap: 'wrap',
  gap: 12,
  padding: '10px 16px',
  backgroundColor: game.Raised,
  borderBottom: `1px solid ${game.Line}`,
});
export const ActionText = style({
  flex: '1 1 220px',
  minWidth: 0,
  display: 'flex',
  flexDirection: 'column',
  gap: 2,
  ...forgeType.body,
});
export const ActionSub = style({ ...forgeType.caption, color: game.Muted });
export const Actions = style({ display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: 8 });
export const SmallButton = gameButton({ variant: 'secondary', size: 'sm' });
export const SmallPrimary = gameButton({ variant: 'primary', size: 'sm' });
export const SmallGhost = gameButton({ variant: 'ghost', size: 'sm' });
export const SmallDanger = gameButton({ variant: 'danger', size: 'sm' });

// Let the hand take its natural height and give the felt the rest of the page.
const PHONE_TABLE = `screen and (max-width: 640px), ${SHORT_SCREEN}`;
const playing = `${StagePage}[data-playing="true"]`;
globalStyle(playing, {
  '@media': { [PHONE_TABLE]: { display: 'flex', flexDirection: 'column' } },
});
globalStyle(`${playing} ${Inner}`, {
  '@media': {
    [PHONE_TABLE]: { flex: 1, margin: 0, padding: 6, gap: 6, maxWidth: 'none' },
  },
});
globalStyle(`${playing} ${ActionBar}`, {
  '@media': { [PHONE_TABLE]: { padding: '0 10px', gap: 4 } },
});
globalStyle(`${playing} ${Actions}`, {
  '@media': {
    [PHONE_TABLE]: { gap: 4 },
    [SHORT_SCREEN]: { flexShrink: 0, flexWrap: 'nowrap' },
  },
});
globalStyle(`${playing} ${Actions} button`, {
  '@media': {
    [PHONE_TABLE]: { padding: '0 8px', minWidth: 44, height: 44 },
    [SHORT_SCREEN]: { height: 40 },
  },
});
