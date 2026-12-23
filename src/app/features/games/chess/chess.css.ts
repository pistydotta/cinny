import { createVar, globalStyle, keyframes, style } from '@vanilla-extract/css';
import { toRem } from 'folds';
import { game, LobbyScope, StageScope } from '../ui/gameTheme.css';
import { gameButton } from '../ui/gameUi.css';
import { SHORT_SCREEN } from '../ui/shortScreen';
import { tint } from '../ui/tint';
import { forgeInset, forgeMotion, forgeRadius, forgeType } from '../../forge-theme/tokens';

/* ---------- Buttons ---------- */

export const Button = gameButton({ variant: 'secondary', size: 'md' });
export const PrimaryButton = gameButton({ variant: 'primary', size: 'md' });
export const GhostButton = gameButton({ variant: 'ghost', size: 'md' });
export const BigPrimary = style([
  gameButton({ variant: 'primary', size: 'lg' }),
  { width: '100%' },
]);
export const SmallButton = gameButton({ variant: 'secondary', size: 'sm' });
export const SmallPrimary = gameButton({ variant: 'primary', size: 'sm' });
export const SmallGhost = gameButton({ variant: 'ghost', size: 'sm' });
export const SmallDanger = gameButton({ variant: 'danger', size: 'sm' });
export const ButtonRow = style({
  display: 'flex',
  flexWrap: 'wrap',
  justifyContent: 'center',
  gap: toRem(8),
});

/* ---------- Text ---------- */

export const Muted = style({ ...forgeType.bodySm, color: game.Muted, margin: 0 });
export const Error = style({ ...forgeType.body, color: game.Critical, margin: 0 });
export const Loading = style({ ...forgeType.body, color: game.Muted, padding: toRem(24) });
export const SectionTitle = style({ ...forgeType.title, margin: `0 0 ${toRem(12)}` });

export const Card = style({
  display: 'flex',
  flexDirection: 'column',
  gap: toRem(12),
  padding: toRem(16),
  borderRadius: forgeRadius.card,
  backgroundColor: game.Raised,
  boxShadow: forgeInset(game.Line),
  minWidth: 0,
});
export const CardTitle = style({
  ...forgeType.heading,
  display: 'flex',
  alignItems: 'center',
  gap: toRem(8),
  margin: 0,
});

/* ---------- Pieces outside the board ---------- */

// chessground's piece set draws `.cg-wrap piece.<role>.<color>`; these undo its board placement.
export const PieceIcon = style({
  display: 'inline-block',
  width: '1.15em',
  height: '1.15em',
  flexShrink: 0,
  verticalAlign: 'middle',
});
globalStyle(`${PieceIcon}.cg-wrap`, { position: 'relative', boxSizing: 'border-box' });
globalStyle(`${PieceIcon}.cg-wrap piece`, {
  position: 'static',
  display: 'block',
  width: '100%',
  height: '100%',
  transform: 'none',
  willChange: 'auto',
});

/* ---------- The board ---------- */

const light = createVar();
const dark = createVar();
const themes = {
  // Close to the big sites' defaults, and one in the app's own ember.
  green: { [light]: '#ebecd0', [dark]: '#779556' },
  wood: { [light]: '#f0d9b5', [dark]: '#b58863' },
  blue: { [light]: '#dee3e6', [dark]: '#8ca2ad' },
  ember: { [light]: '#f3e1c7', [dark]: '#b86a43' },
};
const themeSelectors = Object.keys(themes).reduce<Record<string, { vars: Record<string, string> }>>(
  (all, t) => ({ ...all, [`&[data-theme="${t}"]`]: { vars: themes[t as keyof typeof themes] } }),
  {}
);

export const BoardFrame = style({
  position: 'relative',
  width: '100%',
  aspectRatio: '1',
  borderRadius: toRem(4),
  boxShadow: '0 6px 24px rgba(0, 0, 0, 0.35)',
  vars: themes.green,
  selectors: themeSelectors,
});
export const Board = style({ width: '100%', height: '100%' });

// Two by two squares, light on a8 (top left either way up), repeated over the board.
globalStyle(`${BoardFrame} cg-board`, {
  borderRadius: toRem(4),
  backgroundColor: light,
  backgroundImage: `conic-gradient(${dark} 0 25%, ${light} 0 50%, ${dark} 0 75%, ${light} 0)`,
  backgroundSize: '25% 25%',
});
const marks: Record<string, Record<string, string>> = {
  'square.last-move': { backgroundColor: 'rgba(255, 228, 64, 0.42)' },
  'square.selected': { backgroundColor: 'rgba(255, 228, 64, 0.55)' },
  'square.move-dest': {
    background: 'radial-gradient(rgba(0, 0, 0, 0.17) 19%, rgba(0, 0, 0, 0) 20%)',
    cursor: 'pointer',
  },
  'square.move-dest:hover': { background: 'rgba(0, 0, 0, 0.1)' },
  'square.oc.move-dest': {
    background: 'radial-gradient(transparent 0%, transparent 79%, rgba(0, 0, 0, 0.17) 80%)',
  },
  'square.premove-dest': {
    background: 'radial-gradient(rgba(40, 80, 170, 0.35) 19%, rgba(0, 0, 0, 0) 20%)',
  },
  'square.oc.premove-dest': {
    background: 'radial-gradient(transparent 0%, transparent 79%, rgba(40, 80, 170, 0.3) 80%)',
  },
  'square.current-premove': { backgroundColor: 'rgba(60, 100, 190, 0.45)' },
  'square.check': {
    background:
      'radial-gradient(ellipse at center, rgba(255, 30, 30, 1) 0%, rgba(231, 0, 0, 0.9) 25%, rgba(169, 0, 0, 0) 89%)',
  },
};
Object.keys(marks).forEach((selector) =>
  globalStyle(`${BoardFrame} cg-board ${selector}`, marks[selector])
);
// Coordinates on the edge squares, in the colour of the other square: ranks at the top left of
// the first file, files at the bottom right of the first rank.
globalStyle(`${BoardFrame} coords`, {
  fontSize: 'clamp(9px, 1.9cqi, 14px)',
  fontWeight: 700,
  opacity: 1,
  fontFamily: 'inherit',
});
globalStyle(`${BoardFrame} coords.ranks`, { top: '2px', left: '4px' });
globalStyle(`${BoardFrame} coords.ranks coord`, { transform: 'none' });
globalStyle(`${BoardFrame} coords.files`, {
  left: 0,
  bottom: '1px',
  height: 'auto',
  textTransform: 'none',
});
globalStyle(`${BoardFrame} coords.files coord`, { textAlign: 'right', paddingRight: '4px' });
// a1 is dark: rank 1 and file a, the first of each, sit on dark squares either way up.
globalStyle(
  [
    `${BoardFrame} .orientation-white .ranks :nth-child(odd)`,
    `${BoardFrame} .orientation-white .files :nth-child(odd)`,
    `${BoardFrame} .orientation-black .ranks :nth-child(even)`,
    `${BoardFrame} .orientation-black .files :nth-child(even)`,
  ].join(', '),
  { color: light }
);
globalStyle(
  [
    `${BoardFrame} .orientation-white .ranks :nth-child(even)`,
    `${BoardFrame} .orientation-white .files :nth-child(even)`,
    `${BoardFrame} .orientation-black .ranks :nth-child(odd)`,
    `${BoardFrame} .orientation-black .files :nth-child(odd)`,
  ].join(', '),
  { color: dark }
);

const scrimIn = keyframes({ from: { opacity: 0 }, to: { opacity: 1 } });
const pickerIn = keyframes({
  from: { opacity: 0, transform: 'scaleY(0.6)' },
  to: { opacity: 1, transform: 'none' },
});

export const PromotionScrim = style({
  position: 'absolute',
  inset: 0,
  zIndex: 30,
  backgroundColor: 'rgba(0, 0, 0, 0.5)',
  borderRadius: toRem(4),
  animation: `${scrimIn} 120ms ${forgeMotion.easeOut}`,
});
export const PromotionCancel = style({
  position: 'absolute',
  inset: 0,
  width: '100%',
  height: '100%',
  border: 0,
  padding: 0,
  background: 'transparent',
  cursor: 'default',
});
// A card that grows out of the promotion square: the four pieces, named, and a close button.
export const PromotionColumn = style({
  position: 'absolute',
  width: '12.5%',
  '@media': {
    [SHORT_SCREEN]: {
      width: toRem(56),
      maxHeight: '100%',
      overflowY: 'auto',
    },
  },
  display: 'flex',
  flexDirection: 'column',
  overflow: 'hidden',
  borderRadius: toRem(10),
  backgroundColor: '#f7f4ee',
  boxShadow: `0 0 0 2px ${game.Accent}, 0 12px 32px rgba(0, 0, 0, 0.6)`,
  animation: `${pickerIn} 160ms ${forgeMotion.easeOut}`,
  selectors: {
    '&[data-from="top"]': { transformOrigin: 'top' },
    '&[data-from="bottom"]': { transformOrigin: 'bottom' },
  },
});
export const PromotionChoice = style({
  position: 'relative',
  width: '100%',
  aspectRatio: '1',
  '@media': { [SHORT_SCREEN]: { height: toRem(52), flexShrink: 0 } },
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'center',
  padding: '4% 8% 2%',
  border: 0,
  borderBottom: '1px solid rgba(0, 0, 0, 0.08)',
  cursor: 'pointer',
  background: 'transparent',
  color: '#3a332b',
  transition: `background-color ${forgeMotion.fast} ${forgeMotion.easeOut}`,
  selectors: {
    '&:hover, &:focus-visible': { backgroundColor: tint(game.Accent, 22), outline: 'none' },
  },
});
globalStyle(`${PromotionChoice} ${PieceIcon}`, {
  width: '82%',
  height: 'auto',
  flex: 1,
  minHeight: 0,
  transition: `transform ${forgeMotion.fast} ${forgeMotion.easeOut}`,
});
globalStyle(
  `${PromotionChoice}:hover ${PieceIcon}, ${PromotionChoice}:focus-visible ${PieceIcon}`,
  {
    transform: 'scale(1.1)',
  }
);
export const PromotionName = style({
  fontSize: 'clamp(8px, 1.6cqi, 12px)',
  fontWeight: 700,
  lineHeight: 1.2,
  letterSpacing: '0.02em',
  textTransform: 'uppercase',
});
export const PromotionClose = style({
  width: '100%',
  aspectRatio: '2',
  '@media': { [SHORT_SCREEN]: { height: toRem(44), flexShrink: 0 } },
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  border: 0,
  cursor: 'pointer',
  backgroundColor: '#e8e3da',
  color: '#6b6258',
  transition: `color ${forgeMotion.fast} ${forgeMotion.easeOut}`,
  selectors: { '&:hover, &:focus-visible': { color: '#2a241e', outline: 'none' } },
});

export const BoardOverlay = style({
  position: 'absolute',
  inset: 0,
  zIndex: 20,
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  padding: toRem(16),
  '@media': { [SHORT_SCREEN]: { padding: toRem(4) } },
  backgroundColor: 'rgba(0, 0, 0, 0.38)',
  borderRadius: toRem(4),
});
export const OverlayCard = style({
  position: 'relative',
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'center',
  gap: toRem(12),
  width: 'min(340px, 100%)',
  padding: `${toRem(24)} ${toRem(20)} ${toRem(20)}`,
  borderRadius: toRem(12),
  backgroundColor: game.Raised,
  boxShadow: `${forgeInset(game.Line)}, 0 12px 40px rgba(0, 0, 0, 0.55)`,
  textAlign: 'center',
  '@media': {
    [SHORT_SCREEN]: { gap: toRem(6), padding: toRem(10), maxHeight: '100%', overflowY: 'auto' },
  },
});
export const OverlayTitle = style({
  ...forgeType.title,
  margin: 0,
  '@media': { [SHORT_SCREEN]: forgeType.heading },
});
export const OverlayActions = style({
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'stretch',
  gap: toRem(8),
  width: '100%',
  '@media': { [SHORT_SCREEN]: { gap: toRem(4) } },
});
export const OverlayClose = style({ position: 'absolute', top: toRem(8), right: toRem(8) });

/* ---------- The game screen ---------- */

export const GamePage = style([
  StageScope,
  {
    width: '100%',
    height: '100%',
    overflowY: 'auto',
    backgroundColor: game.Bg,
    display: 'flex',
    flexDirection: 'column',
    // Sizes the board from the room the page has, not the window.
    containerType: 'size',
  },
]);

const WIDE = '(min-width: 880px)';
const board = createVar();

export const GameLayout = style({
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'center',
  gap: toRem(16),
  padding: toRem(12),
  vars: { [board]: 'min(calc(100cqw - 24px), 640px)' },
  '@media': {
    [`not ${SHORT_SCREEN}`]: {
      '@container': {
        [WIDE]: {
          flexDirection: 'row',
          alignItems: 'flex-start',
          justifyContent: 'center',
          gap: toRem(24),
          padding: `${toRem(16)} ${toRem(24)}`,
          // What's left beside the side panel, and under the top bar and the two player bars.
          vars: { [board]: 'max(320px, min(calc(100cqw - 470px), calc(100cqh - 230px)))' },
        },
      },
    },
    [SHORT_SCREEN]: {
      display: 'grid',
      flex: 1,
      minHeight: 0,
      containerType: 'size',
      gridTemplateColumns: 'auto minmax(0, 540px)',
      gridTemplateRows: 'auto minmax(0, 1fr) auto',
      alignItems: 'stretch',
      justifyContent: 'center',
      gap: '4px 12px',
      padding: '4px 8px',
      // Use the height left by the header, keeping space for the controls on narrow screens.
      vars: { [board]: 'min(100cqh, 52cqw, calc(100cqw - 300px))' },
    },
  },
});
export const BoardColumn = style({
  display: 'flex',
  flexDirection: 'column',
  gap: toRem(6),
  width: `calc(${board} + 28px)`,
  maxWidth: '100%',
  alignItems: 'flex-end',
  '@media': { [SHORT_SCREEN]: { display: 'contents' } },
});
export const BoardRow = style({
  display: 'flex',
  gap: toRem(8),
  alignItems: 'stretch',
  '@media': { [SHORT_SCREEN]: { gridArea: '1 / 1 / -1', alignSelf: 'center' } },
});
export const BoardSlot = style({
  position: 'relative',
  width: board,
  containerType: 'inline-size',
});
globalStyle(`${BoardColumn} > :not(${BoardRow})`, {
  width: board,
  '@media': { [SHORT_SCREEN]: { gridColumn: 2, width: '100%', minHeight: toRem(40) } },
});

export const SidePanel = style({
  display: 'flex',
  flexDirection: 'column',
  gap: toRem(12),
  width: '100%',
  maxWidth: toRem(640),
  '@media': {
    [`not ${SHORT_SCREEN}`]: { '@container': { [WIDE]: { width: toRem(380), flexShrink: 0 } } },
    [SHORT_SCREEN]: {
      gridArea: '2 / 2',
      overflowY: 'auto',
      gap: toRem(4),
      containerType: 'inline-size',
    },
  },
});

/* ---------- Players and clocks ---------- */

export const PlayerBar = style({
  display: 'flex',
  alignItems: 'center',
  gap: toRem(10),
  minHeight: toRem(48),
  minWidth: 0,
});
export const PlayerAvatar = style({
  width: toRem(38),
  height: toRem(38),
  flexShrink: 0,
  borderRadius: forgeRadius.control,
  overflow: 'hidden',
  display: 'grid',
  placeItems: 'center',
  backgroundColor: game.Raised,
  fontSize: toRem(30),
  selectors: { '&[data-computer="true"]': { backgroundColor: tint(game.Accent, 30) } },
});
globalStyle(`${PlayerAvatar} img`, { width: '100%', height: '100%', objectFit: 'cover' });
export const PlayerInfo = style({ display: 'flex', flexDirection: 'column', minWidth: 0, flex: 1 });
export const PlayerName = style({
  ...forgeType.body,
  fontWeight: 700,
  display: 'flex',
  alignItems: 'center',
  gap: toRem(8),
  minWidth: 0,
});
export const PlayerNameText = style({
  overflow: 'hidden',
  textOverflow: 'ellipsis',
  whiteSpace: 'nowrap',
});
export const Taken = style({
  display: 'flex',
  alignItems: 'center',
  minHeight: toRem(18),
  fontSize: toRem(18),
  '@media': { [SHORT_SCREEN]: { overflow: 'hidden', minHeight: 0 } },
});
export const TakenPiece = style({
  marginRight: toRem(-6),
  selectors: { '&:not([data-role="p"]) + &[data-role="p"]': { marginLeft: toRem(8) } },
});
export const Ahead = style({ ...forgeType.caption, color: game.Muted, marginLeft: toRem(10) });
export const WinBadge = style({
  ...forgeType.caption,
  fontWeight: 800,
  padding: `0 ${toRem(6)}`,
  borderRadius: forgeRadius.pill,
  backgroundColor: game.Accent,
  color: game.OnAccent,
});
const pulse = keyframes({ '0%, 100%': { opacity: 0.45 }, '50%': { opacity: 1 } });
export const Thinking = style({
  ...forgeType.caption,
  color: game.Accent,
  animation: `${pulse} 1.2s ease-in-out infinite`,
});

export const Clock = style({
  display: 'flex',
  alignItems: 'center',
  gap: toRem(6),
  minWidth: toRem(104),
  justifyContent: 'flex-end',
  padding: `${toRem(6)} ${toRem(12)}`,
  borderRadius: toRem(6),
  backgroundColor: game.Raised,
  color: game.Muted,
  fontSize: toRem(22),
  lineHeight: 1.1,
  fontWeight: 700,
  fontVariantNumeric: 'tabular-nums',
  boxShadow: forgeInset(game.Line),
  selectors: {
    '&[data-running="true"]': { backgroundColor: game.Ink, color: game.Bg, boxShadow: 'none' },
    '&[data-running="true"][data-low="true"]': { backgroundColor: game.Critical, color: '#fff' },
  },
});

/* ---------- Side panel ---------- */

export const Controls = style({
  display: 'contents',
  '@media': {
    [SHORT_SCREEN]: { display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: toRem(4) },
  },
});
globalStyle(`${SidePanel} > *`, {
  '@media': { [SHORT_SCREEN]: { flexShrink: 0 } },
});
globalStyle(`${SidePanel} button, ${OverlayCard} button`, {
  '@media': { [SHORT_SCREEN]: { minHeight: 44, minWidth: 44 } },
});
globalStyle(`${OverlayActions} button`, {
  '@media': { [SHORT_SCREEN]: { paddingInline: toRem(6), whiteSpace: 'normal' } },
});
globalStyle(`${OverlayCard}[data-result] ${OverlayTitle}`, {
  '@media': { [SHORT_SCREEN]: { paddingInline: toRem(34) } },
});

export const StatusCard = style([
  Card,
  {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    '@media': {
      [SHORT_SCREEN]: {
        flex: '1 1 78px',
        minHeight: 44,
        padding: '2px 8px',
        gap: toRem(4),
        flexWrap: 'nowrap',
      },
    },
    selectors: {
      '&[data-turn="true"]': {
        boxShadow: forgeInset(game.Accent),
        backgroundColor: tint(game.Accent, 12),
      },
    },
  },
]);
export const StatusTitle = style({
  ...forgeType.title,
  margin: 0,
  '@media': { [SHORT_SCREEN]: { ...forgeType.body, fontWeight: 700, overflowWrap: 'anywhere' } },
});
globalStyle(`${StatusCard} > div`, {
  '@media': { [SHORT_SCREEN]: { minWidth: 0 } },
});
globalStyle(`${StatusCard} button`, {
  '@media': { [SHORT_SCREEN]: { paddingInline: 4, whiteSpace: 'normal', maxWidth: '45%' } },
});
export const StatusSub = style({ ...forgeType.bodySm, color: game.Muted, margin: 0 });
export const Offer = style([
  Card,
  {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    boxShadow: forgeInset(game.Accent),
    fontWeight: 600,
    '@media': {
      [SHORT_SCREEN]: {
        ...forgeType.body,
        fontWeight: 600,
        padding: '0 8px',
        gap: toRem(4),
        flexWrap: 'nowrap',
        overflowWrap: 'anywhere',
      },
    },
  },
]);
export const Pending = style({
  ...forgeType.bodySm,
  color: game.Muted,
  margin: 0,
  fontStyle: 'italic',
});
globalStyle(`${Offer} ${ButtonRow}`, {
  '@media': { [SHORT_SCREEN]: { flexShrink: 0 } },
});
globalStyle(`${Controls} ${Offer}, ${Controls} ${Pending}`, {
  '@media': { [SHORT_SCREEN]: { order: 1, flexBasis: '100%' } },
});
export const ActionRow = style({
  display: 'flex',
  flexWrap: 'wrap',
  gap: toRem(8),
  '@media': { [SHORT_SCREEN]: { gap: toRem(4) } },
});
globalStyle(`${ActionRow} button`, {
  '@media': { [SHORT_SCREEN]: { paddingInline: toRem(6), gap: toRem(4) } },
});

export const MovesPanel = style([
  Card,
  {
    padding: 0,
    gap: 0,
    overflow: 'hidden',
    '@media': {
      [SHORT_SCREEN]: { flex: '1 0 44px', flexDirection: 'row' },
    },
  },
]);
export const MoveRows = style({
  // The list is its rows' offsetParent, for keeping the current move in view.
  position: 'relative',
  maxHeight: toRem(300),
  minHeight: toRem(120),
  overflowY: 'auto',
  padding: `${toRem(4)} 0`,
  '@media': { [SHORT_SCREEN]: { flex: 1, minHeight: 0, maxHeight: 'none', padding: 0 } },
});
export const MovesEmpty = style({
  ...forgeType.bodySm,
  color: game.Muted,
  padding: toRem(12),
  margin: 0,
});
export const MoveRow = style({
  display: 'grid',
  gridTemplateColumns: `${toRem(44)} 1fr 1fr`,
  '@media': { [SHORT_SCREEN]: { gridTemplateColumns: '32px 1fr 1fr' } },
  alignItems: 'center',
  selectors: { '&:nth-child(even)': { backgroundColor: tint(game.Ink, 4) } },
});
export const MoveNumber = style({
  ...forgeType.bodySm,
  color: game.Muted,
  textAlign: 'right',
  paddingRight: toRem(10),
});
export const MoveCell = style({
  ...forgeType.body,
  fontWeight: 600,
  display: 'flex',
  alignItems: 'center',
  gap: toRem(4),
  margin: `${toRem(2)} ${toRem(4)}`,
  '@media': { [SHORT_SCREEN]: { margin: '0 2px', paddingInline: 4 } },
  padding: `${toRem(3)} ${toRem(8)}`,
  border: 0,
  borderRadius: forgeRadius.control,
  background: 'transparent',
  color: game.Ink,
  textAlign: 'left',
  cursor: 'pointer',
  fontFamily: 'inherit',
  selectors: {
    'button&:hover': { backgroundColor: game.RaisedHover },
    '&[aria-current="true"]': { backgroundColor: tint(game.Accent, 28) },
  },
});
const judgementColor = { inaccuracy: '#e3b341', mistake: '#ec8a2e', blunder: '#e5484d' };
export const MoveMark = style({ fontWeight: 800 });
Object.keys(judgementColor).forEach((j) => {
  const value = judgementColor[j as keyof typeof judgementColor];
  globalStyle(`${MoveCell}[data-judgement="${j}"] ${MoveMark}`, { color: value });
});
export const MovesResult = style({
  ...forgeType.heading,
  textAlign: 'center',
  margin: `${toRem(6)} 0`,
  '@media': { [SHORT_SCREEN]: { alignSelf: 'center', margin: '0 6px', ...forgeType.bodySm } },
});
export const NavRow = style({
  display: 'flex',
  justifyContent: 'center',
  gap: toRem(4),
  padding: toRem(6),
  borderTop: `1px solid ${game.Line}`,
  '@media': {
    '(pointer: coarse)': { paddingBlock: 0 },
    [SHORT_SCREEN]: {
      borderTop: 0,
      borderLeft: `1px solid ${game.Line}`,
      alignItems: 'center',
      padding: 0,
      gap: 0,
    },
  },
});
globalStyle(`${SidePanel} ${NavRow}`, {
  '@container': {
    '(max-width: 360px)': { display: 'grid', gridTemplateColumns: 'repeat(2, 44px)' },
  },
});
globalStyle(`${SidePanel} ${MovesPanel}`, {
  '@container': { '(max-width: 360px)': { minHeight: 88 } },
});
globalStyle(`${NavRow} button`, {
  '@media': { '(pointer: coarse)': { width: 44, height: 44 } },
});
export const DoubleChevron = style({ marginLeft: toRem(-12) });

export const Comments = style({
  display: 'flex',
  flexDirection: 'column',
  gap: toRem(6),
  maxHeight: toRem(180),
  overflowY: 'auto',
  overflowWrap: 'anywhere',
});
export const Comment = style({ ...forgeType.bodySm, margin: 0 });
export const CommentForm = style({ display: 'flex', gap: toRem(8) });
export const Input = style({
  flex: 1,
  minWidth: 0,
  height: toRem(40),
  padding: `0 ${toRem(12)}`,
  border: 0,
  borderRadius: forgeRadius.control,
  backgroundColor: game.Bg,
  boxShadow: forgeInset(game.Line),
  color: game.Ink,
  font: 'inherit',
  outline: 'none',
  selectors: { '&:focus': { boxShadow: forgeInset(game.Accent, 2) } },
});

/* ---------- Review ---------- */

export const ReviewCard = style([
  Card,
  {
    '@media': {
      [SHORT_SCREEN]: {
        display: 'grid',
        alignItems: 'center',
        gridTemplateColumns: 'minmax(0, 1fr) auto',
        gap: '2px 8px',
        padding: '4px 8px',
      },
    },
  },
]);
globalStyle(`${ReviewCard} button, ${ReviewCard} table`, {
  '@media': { [SHORT_SCREEN]: { gridArea: '1 / 2 / 3' } },
});
globalStyle(`${ReviewCard} ${CardTitle}`, {
  '@media': { [SHORT_SCREEN]: { ...forgeType.bodySm, fontWeight: 700 } },
});
export const EvalBar = style({
  position: 'relative',
  width: toRem(20),
  flexShrink: 0,
  borderRadius: toRem(3),
  overflow: 'hidden',
  backgroundColor: '#3b3935',
});
export const EvalFill = style({
  position: 'absolute',
  left: 0,
  right: 0,
  bottom: 0,
  backgroundColor: '#f2f1ec',
  transition: `height ${forgeMotion.slow} ${forgeMotion.easeOut}`,
  selectors: { [`${EvalBar}[data-flipped="true"] &`]: { bottom: 'auto', top: 0 } },
});
export const EvalLabel = style({
  position: 'absolute',
  left: 0,
  right: 0,
  textAlign: 'center',
  fontSize: toRem(9),
  fontWeight: 800,
  top: toRem(4),
  color: '#f2f1ec',
  selectors: {
    '&[data-white="true"]': { top: 'auto', bottom: toRem(4), color: '#3b3935' },
    [`${EvalBar}[data-flipped="true"] &`]: { top: 'auto', bottom: toRem(4) },
    [`${EvalBar}[data-flipped="true"] &[data-white="true"]`]: { top: toRem(4), bottom: 'auto' },
  },
});
export const Graph = style({
  width: '100%',
  height: toRem(64),
  '@media': { [SHORT_SCREEN]: { gridColumn: 1, height: 44 } },
  borderRadius: toRem(6),
  cursor: 'pointer',
  display: 'block',
});
export const GraphBlack = style({ fill: '#3b3935' });
export const GraphWhite = style({ fill: '#e9e7e0' });
export const GraphMid = style({ stroke: 'rgba(128, 128, 128, 0.6)', strokeDasharray: '3 3' });
export const GraphCursor = style({ stroke: game.Accent, strokeWidth: 2 });
export const GraphDot = style({ stroke: '#fff', strokeWidth: 1 });
Object.keys(judgementColor).forEach((j) => {
  const value = judgementColor[j as keyof typeof judgementColor];
  globalStyle(`${GraphDot}[data-judgement="${j}"]`, { fill: value });
});
export const Progress = style({
  height: toRem(6),
  borderRadius: forgeRadius.pill,
  backgroundColor: game.Line,
  overflow: 'hidden',
});
globalStyle(`${Progress} > div`, {
  height: '100%',
  backgroundColor: game.Accent,
  transition: `width ${forgeMotion.base} linear`,
});
export const ReviewTable = style({
  width: '100%',
  borderCollapse: 'collapse',
  ...forgeType.bodySm,
});
globalStyle(`${ReviewTable} th, ${ReviewTable} td`, {
  padding: `${toRem(4)} ${toRem(6)}`,
  textAlign: 'center',
  '@media': { [SHORT_SCREEN]: { padding: '1px 4px' } },
});
globalStyle(`${ReviewTable} th[scope="row"]`, {
  textAlign: 'left',
  maxWidth: toRem(120),
  '@media': { [SHORT_SCREEN]: { maxWidth: toRem(48) } },
  overflow: 'hidden',
  textOverflow: 'ellipsis',
  whiteSpace: 'nowrap',
});
export const ReviewNote = style({
  ...forgeType.bodySm,
  margin: 0,
  padding: `${toRem(6)} ${toRem(10)}`,
  borderLeft: `3px solid ${game.Line}`,
  '@media': { [SHORT_SCREEN]: { gridColumn: '1 / -1', padding: '0 4px' } },
});
Object.keys(judgementColor).forEach((j) => {
  const value = judgementColor[j as keyof typeof judgementColor];
  globalStyle(`${ReviewTable} th[data-judgement="${j}"]`, { color: value });
  globalStyle(`${ReviewNote}[data-judgement="${j}"]`, { borderLeftColor: value });
});

/* ---------- Settings ---------- */

export const Settings = style({ display: 'flex', flexDirection: 'column', gap: toRem(14) });
export const ThemeRow = style({
  display: 'grid',
  gridTemplateColumns: 'repeat(4, 1fr)',
  gap: toRem(8),
});
export const ThemeChoice = style({
  ...forgeType.caption,
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'center',
  gap: toRem(6),
  padding: toRem(8),
  border: 0,
  borderRadius: forgeRadius.card,
  backgroundColor: 'transparent',
  color: game.Ink,
  cursor: 'pointer',
  fontFamily: 'inherit',
  selectors: {
    '&:hover': { backgroundColor: game.RaisedHover },
    '&[aria-checked="true"]': {
      boxShadow: forgeInset(game.Accent, 2),
      backgroundColor: tint(game.Accent, 12),
    },
  },
});
export const ThemeSwatch = style({
  width: toRem(56),
  height: toRem(56),
  borderRadius: toRem(4),
  backgroundImage: `conic-gradient(${dark} 0 25%, ${light} 0 50%, ${dark} 0 75%, ${light} 0)`,
  backgroundSize: '50% 50%',
  vars: themes.green,
  selectors: themeSelectors,
});
export const Check = style({
  ...forgeType.body,
  display: 'flex',
  alignItems: 'center',
  gap: toRem(10),
  cursor: 'pointer',
});
// The app's reset sets `appearance: none` on inputs, which hides a bare checkbox.
globalStyle(`${Check} input`, {
  appearance: 'auto',
  flexShrink: 0,
  margin: 0,
  width: toRem(18),
  height: toRem(18),
  accentColor: game.Accent,
});

/* ---------- Lobby ---------- */

export const LobbyPage = style([
  LobbyScope,
  { height: '100%', overflowY: 'auto', backgroundColor: game.Bg },
]);
export const LobbyInner = style({
  maxWidth: toRem(1080),
  margin: '0 auto',
  padding: `${toRem(24)} ${toRem(16)} ${toRem(48)}`,
  display: 'flex',
  flexDirection: 'column',
  gap: toRem(28),
});
export const Hero = style({
  display: 'grid',
  gridTemplateColumns: 'minmax(0, 1.25fr) minmax(0, 1fr)',
  gap: toRem(16),
  alignItems: 'start',
  '@media': { 'screen and (max-width: 820px)': { gridTemplateColumns: 'minmax(0, 1fr)' } },
});
export const TimeGrid = style({
  display: 'grid',
  gridTemplateColumns: 'repeat(4, minmax(0, 1fr))',
  gap: toRem(8),
  '@media': {
    'screen and (max-width: 420px)': { gridTemplateColumns: 'repeat(3, minmax(0, 1fr))' },
  },
});
const choice = {
  border: 0,
  borderRadius: forgeRadius.card,
  backgroundColor: game.Bg,
  boxShadow: forgeInset(game.Line),
  color: game.Ink,
  cursor: 'pointer',
  fontFamily: 'inherit',
  transition: `background-color ${forgeMotion.fast} ${forgeMotion.easeOut}`,
  selectors: {
    '&:hover': { backgroundColor: game.RaisedHover },
    '&[aria-checked="true"]': {
      boxShadow: forgeInset(game.Accent, 2),
      backgroundColor: tint(game.Accent, 16),
    },
  },
} as const;
export const TimeTile = style({
  ...choice,
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'center',
  justifyContent: 'center',
  gap: toRem(2),
  minHeight: toRem(60),
  padding: toRem(6),
});
export const ColorRow = style({
  display: 'grid',
  gridTemplateColumns: 'repeat(3, minmax(0, 1fr))',
  gap: toRem(8),
});
export const ColorTile = style({
  ...choice,
  ...forgeType.bodySm,
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'center',
  gap: toRem(4),
  padding: `${toRem(8)} ${toRem(6)}`,
  fontWeight: 700,
});
// On a light square, like the board, so the black king shows on the dark theme too.
export const ColorKings = style({
  display: 'flex',
  justifyContent: 'center',
  height: toRem(40),
  padding: `${toRem(2)} ${toRem(8)}`,
  borderRadius: toRem(8),
  backgroundColor: '#ebecd0',
});
globalStyle(`${ColorKings} ${PieceIcon}`, { width: toRem(36), height: toRem(36) });
// "Random" shows both kings, a little overlapped.
globalStyle(`${ColorKings} ${PieceIcon} + ${PieceIcon}`, { marginLeft: toRem(-10) });
export const TimeValue = style({ fontSize: toRem(18), lineHeight: 1.2, fontWeight: 800 });
export const TimeSpeed = style({ ...forgeType.caption, color: game.Muted });
export const Field = style({ display: 'flex', flexDirection: 'column', gap: toRem(6) });
export const FieldLabel = style({ ...forgeType.bodySm, fontWeight: 600, color: game.Muted });
export const LevelRow = style({
  display: 'grid',
  gridTemplateColumns: 'repeat(8, minmax(0, 1fr))',
  gap: toRem(6),
});
export const LevelChip = style({
  ...choice,
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  padding: 0,
  height: toRem(40),
  fontWeight: 800,
  fontSize: toRem(15),
});
export const Empty = style([Muted, Card, { alignItems: 'flex-start' }]);
export const TableList = style([
  Card,
  { listStyle: 'none', margin: 0, padding: 0, gap: 0, overflow: 'hidden' },
]);
export const TableRow = style({
  display: 'flex',
  alignItems: 'center',
  gap: toRem(12),
  padding: `${toRem(10)} ${toRem(14)}`,
  selectors: { '& + &': { borderTop: `1px solid ${game.Line}` } },
});
export const SpeedBadge = style({
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'center',
  minWidth: toRem(64),
  padding: `${toRem(4)} ${toRem(8)}`,
  borderRadius: forgeRadius.card,
  backgroundColor: tint(game.Accent, 14),
  lineHeight: 1.2,
});
globalStyle(`${SpeedBadge} strong`, { fontSize: toRem(16), fontWeight: 800 });
globalStyle(`${SpeedBadge} span`, { ...forgeType.caption, color: game.Muted });

// The game "Create game" makes, spelled out above the button.
export const Plan = style({
  display: 'flex',
  alignItems: 'center',
  gap: toRem(14),
  padding: toRem(14),
  borderRadius: forgeRadius.card,
  backgroundColor: game.Bg,
  boxShadow: forgeInset(game.Line),
});
globalStyle(`${Plan} ${SpeedBadge}`, {
  alignSelf: 'stretch',
  justifyContent: 'center',
  minWidth: toRem(76),
});
globalStyle(`${Plan} ${SpeedBadge} strong`, { fontSize: toRem(22) });
export const PlanText = style({
  ...forgeType.bodySm,
  display: 'flex',
  flexDirection: 'column',
  gap: toRem(3),
  minWidth: 0,
  color: game.Muted,
});
globalStyle(`${PlanText} strong`, { ...forgeType.body, fontWeight: 700, color: game.Ink });
export const Custom = style({
  display: 'flex',
  flexDirection: 'column',
  gap: toRem(14),
  paddingTop: toRem(2),
});
export const CustomToggle = style([
  gameButton({ variant: 'ghost', size: 'sm' }),
  { alignSelf: 'center', gap: toRem(6), color: game.Muted },
]);
export const RowMain = style({ display: 'flex', flexDirection: 'column', minWidth: 0, flex: 1 });
export const RowTitle = style({
  ...forgeType.body,
  fontWeight: 700,
  display: 'flex',
  alignItems: 'center',
  gap: toRem(8),
  overflow: 'hidden',
  textOverflow: 'ellipsis',
  whiteSpace: 'nowrap',
});
export const RowMeta = style({ ...forgeType.caption, color: game.Muted });
export const Tag = style({
  ...forgeType.caption,
  padding: `0 ${toRem(6)}`,
  borderRadius: forgeRadius.pill,
  boxShadow: forgeInset(game.Line),
  color: game.Muted,
  fontWeight: 500,
});
export const Rules = style([Card, { gap: toRem(8) }]);
globalStyle(`${Rules} summary`, { ...forgeType.heading, cursor: 'pointer' });
