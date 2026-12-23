import { globalStyle, keyframes, style } from '@vanilla-extract/css';
import { color } from 'folds';
import { game, LobbyScope, StageScope } from '../ui/gameTheme.css';
import { gameButton, TopBar, TopTitle } from '../ui/gameUi.css';
import { forgeInset, forgeRadius, forgeTint, forgeType } from '../../forge-theme/tokens';

/*
 * "Tentos": Truco and Fodinha drawn from above on graphite, with thin rings instead of felt.
 * The games kit's colours (games/ui): the table is the stage, the lobby follows the theme, ember
 * marks the turn and what just happened, and the main action is wine. Truco's scene photo and
 * the plaques drawn over it keep their own warm tones.
 */
const ACCENT = game.Accent;
const TURN_GREEN = '#a7e593';
const ON_ACCENT = game.OnAccent;
const INK = game.Ink;
const MUTED = game.Muted;
const LINE = game.Line;
const SURFACE = game.Bg;
const RAISED = game.Raised;

export const Screen = style([
  StageScope,
  {
    position: 'relative',
    width: '100%',
    height: '100%',
    display: 'flex',
    flexDirection: 'column',
    overflow: 'hidden',
    background: SURFACE,
    color: INK,
    fontSize: 13,
  },
]);

export const Stage = style({ position: 'relative', flex: 1, minHeight: 320 });
/* The seats and the cards; on a phone it starts below the score so the tentos stay clear. */
export const Felt = style({
  position: 'absolute',
  inset: 0,
  selectors: { '&[data-layout="portrait"]': { top: 92 } },
});

export const Rings = style({
  position: 'absolute',
  left: '50%',
  top: '47%',
  width: 'min(62vh, 70%)',
  aspectRatio: '1',
  transform: 'translate(-50%, -50%)',
  borderRadius: '50%',
  border: `1px solid ${LINE}`,
  pointerEvents: 'none',
  '::after': {
    content: '""',
    position: 'absolute',
    inset: '18%',
    borderRadius: '50%',
    border: `1px dashed ${LINE}`,
  },
});

export const TrucoScoreboard = style({
  position: 'absolute',
  top: 14,
  left: 14,
  zIndex: 3,
  display: 'grid',
  justifyItems: 'start',
  gap: 6,
});

export const TrucoOverlays = style({
  display: 'contents',
  selectors: {
    '&[data-responding="true"]': {
      position: 'absolute',
      top: 'var(--call-top, 52px)',
      left: '50%',
      transform: 'translateX(-50%)',
      zIndex: 4,
      display: 'grid',
      justifyItems: 'center',
      gap: 6,
      width: 'min(392px, calc(100% - 24px))',
      pointerEvents: 'none',
    },
  },
  '@media': {
    '(max-width: 780px)': { selectors: { '&[data-responding="true"]': { top: 158 } } },
    '(max-width: 620px)': { selectors: { '&[data-responding="true"]': { top: 288 } } },
    '(max-width: 470px)': { selectors: { '&[data-responding="true"]': { top: 307 } } },
  },
});

const trucoCallImpact = keyframes({
  '0%, 30%, 100%': { boxShadow: '0 4px 16px #18090380' },
  '46%': { boxShadow: '0 4px 16px #18090380, 0 0 0 2px #edbc735e' },
});
export const TrucoCall = style({
  width: '100%',
  boxSizing: 'border-box',
  display: 'grid',
  gap: 8,
  padding: '10px 12px',
  background: '#23160ff7',
  color: '#fff1d8',
  border: '1px solid #896642',
  borderRadius: 10,
  boxShadow: '0 4px 16px #18090380',
  pointerEvents: 'auto',
  '@media': {
    '(prefers-reduced-motion: no-preference)': { animation: `${trucoCallImpact} 450ms` },
  },
});
export const TrucoCallHeader = style({
  display: 'flex',
  alignItems: 'flex-start',
  justifyContent: 'space-between',
  gap: 8,
  overflowWrap: 'anywhere',
});
export const TrucoCallDetail = style({ display: 'block', color: '#e5c9a6', fontSize: 12 });
export const TrucoCallClock = style({
  padding: '2px 7px',
  borderRadius: 5,
  background: ACCENT,
  color: ON_ACCENT,
  fontWeight: 650,
  fontVariantNumeric: 'tabular-nums',
  whiteSpace: 'nowrap',
});
export const TrucoCallTimer = style({
  height: 4,
  borderRadius: 999,
  overflow: 'hidden',
  background: '#ffffff23',
  color: ACCENT,
  selectors: { '&[data-urgent="true"]': { color: '#ff906d' } },
});
globalStyle(`${TrucoCallTimer} > div`, {
  height: '100%',
  borderRadius: 'inherit',
  background: 'currentColor',
  transformOrigin: 'left center',
  transition: 'transform 250ms linear',
  '@media': { '(prefers-reduced-motion: reduce)': { transition: 'none' } },
});
export const TrucoCallActions = style({
  display: 'flex',
  flexWrap: 'wrap',
  gap: 5,
});
export const TrucoCallOption = style({
  flex: '1 1 0',
  minWidth: 0,
  minHeight: 44,
  display: 'grid',
  placeContent: 'center',
  gap: 3,
  padding: '6px 4px',
  borderRadius: 9,
  border: '1px solid #8b6b51',
  background: '#342319',
  color: '#fff1d8',
  font: 'inherit',
  cursor: 'pointer',
  selectors: {
    '&:hover:not(:disabled)': { borderColor: ACCENT },
    '&:focus-visible': { outline: `2px solid ${ACCENT}`, outlineOffset: 2 },
    '&:disabled': { opacity: 0.6, cursor: 'default' },
    '&[aria-pressed="true"], &[data-confirm]': {
      background: ACCENT,
      borderColor: ACCENT,
      color: ON_ACCENT,
      fontWeight: 650,
    },
    '&[data-confirm]': { flexBasis: '100%' },
    '&[data-partner-vote="true"]': {
      background: '#28382a',
      borderColor: '#b9d99e',
      color: '#f2f7e9',
      boxShadow: 'inset 0 0 0 1px #b9d99e',
    },
  },
});
export const TrucoCallOptionLabel = style({ lineHeight: 1.15, fontWeight: 650 });
export const TrucoPartnerMark = style({
  display: 'inline-flex',
  alignItems: 'center',
  justifySelf: 'center',
  gap: 4,
  padding: '2px 5px 2px 2px',
  borderRadius: 999,
  color: '#ecf8da',
  background: '#486047',
  fontSize: 10,
  lineHeight: 1.1,
});
export const TrucoPartnerAvatar = style({
  width: 16,
  height: 16,
  flexShrink: 0,
  display: 'grid',
  placeItems: 'center',
  overflow: 'hidden',
  borderRadius: '50%',
  background: '#def0c9',
  color: '#203122',
  fontSize: 8,
  fontWeight: 700,
});
globalStyle(`${TrucoPartnerAvatar} > img`, { width: '100%', height: '100%', objectFit: 'cover' });
export const TrucoCallHint = style({ flexBasis: '100%', color: '#e5c9a6', fontSize: 11 });
export const TrucoPlayStatus = style({
  position: 'absolute',
  width: 1,
  height: 1,
  padding: 0,
  overflow: 'hidden',
  clipPath: 'inset(50%)',
  whiteSpace: 'nowrap',
});
export const TrucoPlayActions = style({
  position: 'absolute',
  left: 'calc(50% + var(--hand-card-w) * 1.65 + 12px)',
  bottom: 14,
  zIndex: 2,
  display: 'flex',
  alignItems: 'center',
  gap: 8,
  '@media': {
    '(max-width: 580px)': {
      left: 'auto',
      right: 10,
      bottom: 106,
      flexDirection: 'column',
      alignItems: 'flex-end',
      gap: 6,
    },
  },
});
export const TrucoAsk = style({
  display: 'inline-flex',
  alignItems: 'center',
  gap: 9,
  minHeight: 44,
  padding: '4px 15px 4px 12px',
  borderRadius: 999,
  border: '1px solid #dbb989',
  background: 'linear-gradient(165deg, #492923, #2b1916)',
  boxShadow: '0 3px 9px #180b08a0',
  color: '#fff0d7',
  font: 'inherit',
  fontWeight: 650,
  whiteSpace: 'nowrap',
  cursor: 'pointer',
  selectors: {
    '&:hover:enabled': { background: '#60372a', borderColor: '#ffe3ac' },
    '&:active:enabled': { transform: 'translateY(1px)' },
    '&:focus-visible': { outline: '2px solid #ffe3ac', outlineOffset: 3 },
    '&:disabled': { opacity: 0.6, cursor: 'default' },
    '&[aria-pressed="true"]': { borderColor: ACCENT, color: ACCENT },
  },
});
// Cover sits beside the call in the same shape, a shade darker so the call stays the one to look at.
export const CoverButton = style([
  TrucoAsk,
  {
    background: 'linear-gradient(165deg, #2a1713, #160c0a)',
    borderColor: '#a8875f',
    selectors: { '&:hover:enabled': { background: '#3a221b' } },
  },
]);
// Cover's icon: one card face down, with the deck's back.
export const CoverCard = style({
  width: 16,
  height: 22,
  flexShrink: 0,
  borderRadius: 3,
  background:
    'repeating-linear-gradient(45deg, #ffffff1f 0 1px, transparent 1px 3px), repeating-linear-gradient(-45deg, #ffffff1f 0 1px, transparent 1px 3px), linear-gradient(160deg, #b3202f, #7d1020)',
  boxShadow: 'inset 0 0 0 1.5px #f6f2e8, inset 0 0 0 2px #d9b65b, 0 1px 3px #1a0e09aa',
  transform: 'rotate(-8deg)',
});
export const RaiseCards = style({
  position: 'relative',
  display: 'inline-grid',
  placeItems: 'center',
  width: 25,
  height: 26,
  flexShrink: 0,
  '::before': {
    content: '""',
    position: 'absolute',
    width: 14,
    height: 19,
    left: 2,
    top: 3,
    borderRadius: 3,
    border: '1px solid #edcda0',
    background: 'repeating-linear-gradient(45deg, #642d2b 0 2px, #85413a 2px 3px)',
    transform: 'rotate(-17deg)',
  },
});
globalStyle(`${RaiseCards} > span`, {
  zIndex: 0,
  display: 'grid',
  placeItems: 'center',
  width: 16,
  height: 21,
  marginLeft: 7,
  borderRadius: 3,
  background: '#faedcc',
  color: '#39261a',
  fontSize: 9,
  transform: 'rotate(13deg)',
  boxShadow: '0 1px 3px #1a0e09aa',
});

// Every button on these screens: the kit's secondary, or wine when it's the main action.
export const Pill = style([
  gameButton({ variant: 'secondary', size: 'sm' }),
  {
    selectors: {
      '&[data-primary="true"]': {
        backgroundColor: color.Primary.Main,
        color: color.Primary.OnMain,
        boxShadow: 'none',
      },
      '&[data-primary="true"]:hover:not(:disabled)': { backgroundColor: color.Primary.MainHover },
    },
  },
]);

/* Score plaque: Nós / Eles with gold numbers and truco riscos, like a bar chalkboard. */
export const Score = style({
  display: 'flex',
  flexDirection: 'column',
  gap: 7,
  padding: '9px 13px',
  borderRadius: 12,
  background: '#17100aee',
  border: '1px solid #7c5c30',
  boxShadow: '0 5px 16px #0008',
});
export const ScoreRow = style({
  display: 'grid',
  gridTemplateColumns: '40px 22px 1fr',
  alignItems: 'center',
  columnGap: 11,
  minHeight: 24,
});
export const ScoreTeam = style({ fontSize: 15, color: '#e8dcc4' });
export const ScoreNum = style({
  fontSize: 23,
  fontWeight: 600,
  lineHeight: 1,
  textAlign: 'center',
  color: '#c9b48e',
  selectors: { '&[data-ours="true"]': { color: ACCENT } },
});
export const Riscos = style({
  display: 'inline-flex',
  flexWrap: 'wrap',
  alignItems: 'center',
  gap: 8,
  maxWidth: 110,
  minHeight: 18,
});
export const HandTricks = style({
  boxSizing: 'border-box',
  width: 142,
  maxWidth: 'calc(100vw - 28px)',
  padding: '6px 7px',
  border: '1px solid #7c5c30',
  borderRadius: 7,
  background: '#1a120ded',
  color: '#fff0d7',
});
export const HandTricksHeading = style({
  display: 'block',
  marginBottom: 3,
  color: '#dcc398',
  fontSize: 11,
  fontWeight: 650,
});
export const HandTricksList = style({
  display: 'grid',
  rowGap: 3,
  margin: 0,
  padding: 0,
  listStyle: 'none',
  fontSize: 12,
  lineHeight: '16px',
  vars: { '--card-w': '32px' },
});
globalStyle(`${HandTricksList} > li`, {
  display: 'grid',
  gridTemplateColumns: '17px minmax(0, 1fr) auto',
  alignItems: 'center',
  gap: 3,
});
globalStyle(`${HandTricksList} > li > :first-child`, { color: '#d6b983' });
globalStyle(`${HandTricksList} > li[data-mark="open"]`, { color: '#d4bfaa' });
export const HandTricksName = style({
  whiteSpace: 'nowrap',
  overflow: 'hidden',
  textOverflow: 'ellipsis',
});
export const RiscoGroup = style({
  position: 'relative',
  display: 'inline-flex',
  gap: 3,
  padding: '0 2px',
});
export const Risco = style({
  width: 2.5,
  height: 18,
  borderRadius: 1,
  background: '#b7ad99',
  transform: 'rotate(-16deg)',
});
globalStyle(`${RiscoGroup}[data-ours="true"] ${Risco}`, { background: ACCENT });
globalStyle(`${RiscoGroup}[data-five="true"]::after`, {
  content: '""',
  position: 'absolute',
  left: -2,
  right: -2,
  top: '46%',
  height: 2.5,
  borderRadius: 1,
  background: '#b7ad99',
  transform: 'rotate(-28deg)',
});
globalStyle(`${RiscoGroup}[data-five="true"][data-ours="true"]::after`, { background: ACCENT });

export const Center = style({
  position: 'absolute',
  left: '50%',
  top: '47%',
  transform: 'translate(-50%, -50%)',
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'center',
  gap: 4,
  textAlign: 'center',
  zIndex: 1,
  maxWidth: 220,
});
export const CenterTitle = style({ fontSize: 15, color: ACCENT });
export const CenterLine = style({ color: MUTED, fontSize: 12 });
export const MatchResult = style({
  position: 'absolute',
  left: '50%',
  top: '47%',
  transform: 'translate(-50%, -50%)',
  zIndex: 2,
  boxSizing: 'border-box',
  width: 'min(256px, calc(100% - 24px))',
  padding: '11px 12px',
  border: '1px solid #a88656',
  borderRadius: 9,
  background: 'linear-gradient(150deg, #39241b, #21140f)',
  boxShadow: '0 5px 16px #160b08b3',
  color: '#fff1db',
});
export const MatchResultHeader = style({
  display: 'flex',
  justifyContent: 'space-between',
  alignItems: 'center',
  gap: 8,
  fontSize: 15,
  lineHeight: 1.25,
});
export const MatchResultScore = style({
  flexShrink: 0,
  borderRadius: 4,
  padding: '2px 5px',
  background: '#503727',
  color: '#ffe1a7',
  fontSize: 13,
  fontVariantNumeric: 'tabular-nums',
});
export const MatchResultPlayers = style({
  display: 'flex',
  flexWrap: 'wrap',
  gap: '5px 10px',
  margin: '8px 0 0',
  padding: '7px 0 0',
  borderTop: '1px solid #d3af754d',
  listStyle: 'none',
  fontSize: 12,
});
export const MatchResultPlayer = style({
  display: 'flex',
  alignItems: 'center',
  gap: 5,
  minWidth: 0,
  overflowWrap: 'anywhere',
});
export const MatchResultAvatar = style({
  width: 21,
  height: 21,
  flexShrink: 0,
  display: 'grid',
  placeItems: 'center',
  boxSizing: 'border-box',
  border: '1px solid #a88656',
  borderRadius: '50%',
  overflow: 'hidden',
  background: '#563c2b',
  color: '#fff1db',
  fontSize: 9,
  fontWeight: 650,
});
export const MatchResultActions = style({
  display: 'flex',
  justifyContent: 'center',
  marginTop: 9,
});
export const TrucoHandResult = style({
  position: 'absolute',
  top: 'max(146px, 34%)',
  left: '50%',
  transform: 'translate(-50%, -100%)',
  zIndex: 3,
  display: 'grid',
  justifyItems: 'center',
  gap: 8,
  width: 'max-content',
  maxWidth: 'calc(100% - 24px)',
  textAlign: 'center',
});
export const TrucoHandOutcome = style({
  display: 'flex',
  alignItems: 'center',
  gap: 7,
  padding: '6px 10px',
  border: '1px solid #a88656',
  borderRadius: 8,
  background: '#291a12f5',
  color: '#fff1db',
  fontSize: 13,
});
export const TrucoNextHand = style({ display: 'flex', justifyContent: 'center' });
export const TrucoCenterStatus = style({ color: '#e9d7bf', fontSize: 12 });
export const TrucoCenterActions = style({
  display: 'flex',
  flexWrap: 'wrap',
  justifyContent: 'center',
  gap: 6,
  marginTop: 5,
});
export const Callout = style({
  marginTop: 4,
  padding: '4px 12px',
  borderRadius: 999,
  border: `1px solid ${ACCENT}`,
  color: ACCENT,
  fontSize: 14,
  selectors: { '&[data-quiet="true"]': { borderColor: LINE, color: INK, fontSize: 13 } },
});
// Truco's three tricks: gold for us, a muted red for them, outlined while still open.
export const Marks = style({ display: 'flex', gap: 6, marginTop: 2 });
export const Mark = style({
  minWidth: 26,
  padding: '1px 6px',
  borderRadius: 999,
  border: `1px solid ${LINE}`,
  color: MUTED,
  fontSize: 11,
  selectors: {
    '&[data-mark="us"]': { background: ACCENT, borderColor: ACCENT, color: ON_ACCENT },
    '&[data-mark="them"]': { background: '#6b3a35', borderColor: '#6b3a35', color: INK },
    '&[data-mark="tie"]': { borderColor: MUTED, color: INK },
  },
});

// The card itself is games/cards; a Truco card that won its trick gets a gold ring.
export const Card = style({
  selectors: {
    '&[data-win="true"]': { outline: `2px solid ${ACCENT}`, outlineOffset: 2 },
  },
});

const trucoCardStrike = keyframes({
  '0%': {
    opacity: 0,
    transform: 'translate(var(--strike-x), -30px) rotate(var(--strike-angle)) scale(1.1)',
    boxShadow: '0 16px 18px #17090366',
  },
  '14%': { opacity: 1 },
  '43%': {
    opacity: 1,
    transform: 'translate(var(--strike-x), 2px) rotate(var(--strike-angle)) scaleY(0.9)',
    boxShadow: '0 2px 4px #170903cc',
  },
  '59%, 79%': {
    opacity: 1,
    transform: 'translateX(var(--strike-x)) rotate(var(--strike-angle)) scaleY(0.94)',
    boxShadow: '0 3px 5px #170903bb',
  },
  '100%': {
    opacity: 0,
    transform: 'translateX(var(--strike-x)) rotate(var(--strike-angle)) scaleY(0.94)',
    boxShadow: '0 3px 5px #17090300',
  },
});
export const TrucoStrike = style({
  position: 'absolute',
  left: '50%',
  top: '64%',
  zIndex: 3,
  display: 'grid',
  transform: 'translate(-50%, -50%)',
  pointerEvents: 'none',
  vars: { '--card-w': 'clamp(35px, 7vw, 54px)' },
  '@media': { '(prefers-reduced-motion: reduce)': { display: 'none' } },
});
globalStyle(`${TrucoStrike} > ${Card}`, {
  gridArea: '1 / 1',
  vars: { '--strike-x': '-15px', '--strike-angle': '-13deg' },
  animation: `${trucoCardStrike} 420ms ease-out both`,
});
globalStyle(`${TrucoStrike} > ${Card}:last-child`, {
  vars: { '--strike-x': '12px', '--strike-angle': '10deg' },
  animationDelay: '30ms',
});
export const TrickResults = style({
  position: 'absolute',
  // Above the doorway, where the hand's result shows, when the table is seen from further back.
  top: 'var(--notice-top, 52px)',
  left: '50%',
  transform: 'translate(-50%, var(--notice-lift, 0%))',
  zIndex: 3,
  display: 'grid',
  gap: 6,
  width: 'min(320px, calc(100% - 24px))',
  pointerEvents: 'none',
  selectors: {
    [`${TrucoOverlays}[data-responding="true"] &`]: {
      position: 'static',
      transform: 'none',
    },
  },
  '@media': { '(max-width: 620px)': { top: 322 }, '(max-width: 470px)': { top: 341 } },
});

export const TrickNotice = style({
  display: 'flex',
  alignItems: 'center',
  gap: 12,
  padding: '8px 14px 8px 10px',
  // The card that took the trick is the point of the notice, so it is shown at a readable size.
  vars: { '--card-w': '50px' },
  background: '#1a100bf2',
  color: INK,
  border: '1px solid #896642',
  borderRadius: 9,
  boxShadow: '0 4px 12px #0005',
  fontSize: 13,
  overflowWrap: 'anywhere',
});
globalStyle(`${TrickNotice} > ${Card}`, {
  transform: 'rotate(-6deg)',
  filter: `drop-shadow(0 0 6px ${ACCENT}aa)`,
});
export const TrickNoticeTitle = style({ color: ACCENT, fontSize: 12, fontWeight: 650 });
export const TrickNoticeDetail = style({ color: '#d8c8b5', fontSize: 11 });

export const Placed = style({
  position: 'absolute',
  transform: 'translate(-50%, -50%)',
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'center',
  gap: 4,
  zIndex: 2,
  animationName: keyframes({
    from: { opacity: 0, transform: 'translate(-50%, -40%) scale(0.92)' },
    to: { opacity: 1, transform: 'translate(-50%, -50%) scale(1)' },
  }),
  animationDuration: '180ms',
  animationTimingFunction: 'ease-out',
});
export const PlacedName = style({
  maxWidth: 90,
  padding: '1px 7px',
  borderRadius: 999,
  background: RAISED,
  border: `1px solid ${LINE}`,
  color: INK,
  fontSize: 11,
  whiteSpace: 'nowrap',
  overflow: 'hidden',
  textOverflow: 'ellipsis',
  selectors: {
    '&[data-latest="true"]': { borderColor: ACCENT },
    '&[data-win="true"]': { background: ACCENT, borderColor: ACCENT, color: ON_ACCENT },
  },
});

export const Seat = style({
  position: 'absolute',
  transform: 'translate(-50%, -50%)',
  width: 120,
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'center',
  gap: 3,
  textAlign: 'center',
  zIndex: 2,
  selectors: { '&[data-out="true"]': { opacity: 0.4 } },
});
export const Avatar = style({
  position: 'relative',
  width: 42,
  height: 42,
  borderRadius: '50%',
  background: RAISED,
  border: `1.5px solid ${LINE}`,
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  color: INK,
  fontSize: 13,
  selectors: {
    '&[data-turn="true"]': { borderColor: ACCENT },
    '&[data-empty="true"]': {
      borderStyle: 'dashed',
      borderColor: MUTED,
      background: 'transparent',
    },
  },
});
export const AvatarImage = style({
  width: '100%',
  height: '100%',
  borderRadius: '50%',
  objectFit: 'cover',
});
const countdown = keyframes({
  from: { strokeDashoffset: 0 },
  to: { strokeDashoffset: 'var(--ring-length)' },
});
export const Ring = style({
  position: 'absolute',
  inset: -5,
  width: 52,
  height: 52,
  transform: 'rotate(-90deg)',
  pointerEvents: 'none',
});
export const RingFill = style({
  fill: 'none',
  stroke: ACCENT,
  strokeWidth: 3,
  strokeLinecap: 'round',
  strokeDasharray: 'var(--ring-length)',
  animationName: countdown,
  animationTimingFunction: 'linear',
  animationFillMode: 'both',
});
export const SeatName = style({
  maxWidth: 120,
  overflow: 'hidden',
  textOverflow: 'ellipsis',
  whiteSpace: 'nowrap',
});
export const SeatSub = style({
  color: MUTED,
  fontSize: 11,
  selectors: { '&[data-tone="gold"]': { color: ACCENT } },
});
export const Lives = style({ display: 'flex', gap: 3 });
export const Life = style({
  width: 3,
  height: 12,
  borderRadius: 1,
  background: ACCENT,
  selectors: { '&[data-lost="true"]': { background: '#3a3b41' } },
});
export const SeatCards = style({ display: 'flex', gap: 2, vars: { '--card-w': '24px' } });
export const Count = style({ color: MUTED, fontSize: 11, alignSelf: 'center', marginLeft: 3 });
/* Truco: one dot per card an opponent still holds, by their name. */
export const Pips = style({ display: 'flex', gap: 5, marginTop: 1 });
export const Pip = style({
  width: 7,
  height: 7,
  borderRadius: '50%',
  boxSizing: 'border-box',
  background: '#2c2d33',
  border: '1px solid #45474e',
  selectors: {
    '&[data-on="true"]': {
      background: '#56c46a',
      borderColor: '#56c46a',
      boxShadow: '0 0 4px #56c46a99',
    },
  },
});

export const Bar = style({
  flexShrink: 0,
  display: 'flex',
  flexDirection: 'column',
  gap: 10,
  padding: '12px 18px 16px',
  borderTop: `1px solid ${LINE}`,
  background: SURFACE,
  '@media': { 'screen and (max-width: 640px)': { padding: '10px 12px 12px' } },
});
export const Status = style({
  color: MUTED,
  minHeight: 18,
  selectors: { '&[data-mine="true"]': { color: ACCENT } },
});
export const BarRow = style({
  display: 'flex',
  alignItems: 'flex-end',
  justifyContent: 'space-between',
  gap: 12,
  flexWrap: 'wrap',
});
export const Hand = style({
  display: 'flex',
  gap: 8,
  flexWrap: 'wrap',
  vars: { '--card-w': '58px' },
  selectors: {
    '&[data-many="true"]': { gap: 4, vars: { '--card-w': '44px' } },
    '&[data-fanned="true"]': {
      position: 'absolute',
      zIndex: 2,
      bottom: 'var(--hand-bottom, 12px)',
      left: '50%',
      transform: 'translateX(-50%)',
      alignItems: 'flex-end',
      flexWrap: 'nowrap',
      gap: 0,
      vars: { '--card-w': 'var(--hand-card-w, 52px)' },
    },
  },
});
export const HandButton = style({
  padding: 0,
  border: 'none',
  background: 'none',
  borderRadius: 6,
  cursor: 'pointer',
  transition: 'transform 120ms ease',
  selectors: {
    '&:hover:not(:disabled)': { transform: 'translateY(-6px)' },
    '&:disabled': { cursor: 'default' },
    '&:focus-visible': { outline: `2px solid ${ACCENT}`, outlineOffset: 3 },
  },
});
export const Actions = style({ display: 'flex', gap: 8, flexWrap: 'wrap', marginLeft: 'auto' });

const FAN = `${Hand}[data-fanned="true"]`;
const turnFanLift = keyframes({
  '0%, 100%': { translate: '0 0' },
  '42%': { translate: '0 -8px' },
});
globalStyle(`${FAN}[data-play-turn="true"]`, {
  '@media': {
    '(prefers-reduced-motion: no-preference)': { animation: `${turnFanLift} 540ms ease-out` },
  },
});
globalStyle(`${FAN} > ${HandButton}`, {
  position: 'relative',
  transformOrigin: 'center bottom',
  transform: 'translateY(var(--hand-drop)) rotate(var(--hand-angle))',
  boxShadow: '0 4px 12px #0009',
  '@media': { '(prefers-reduced-motion: reduce)': { transition: 'none' } },
});
globalStyle(`${FAN} > ${HandButton} + ${HandButton}`, { marginInlineStart: -8 });
globalStyle(`${FAN} > ${HandButton}:hover:not(:disabled), ${FAN} > ${HandButton}:focus-visible`, {
  zIndex: 1,
  transform: 'translateY(-12px) rotate(var(--hand-angle))',
});

/* The sheet over the table: seats, bots and invitations. */
export const Scrim = style({
  position: 'absolute',
  inset: 0,
  zIndex: 10,
  background: color.Other.Overlay,
  display: 'flex',
  justifyContent: 'flex-end',
});
export const Sheet = style({
  width: 'min(360px, 100%)',
  height: '100%',
  boxSizing: 'border-box',
  overflowY: 'auto',
  padding: 18,
  background: RAISED,
  // Fodinha's page sets a dark text colour; the sheet keeps its own.
  color: INK,
  borderLeft: `1px solid ${LINE}`,
  display: 'flex',
  flexDirection: 'column',
  gap: 14,
});
export const SheetHead = style({ display: 'flex', alignItems: 'flex-start', gap: 8 });
export const SheetTitle = style({ ...forgeType.title, margin: 0 });
export const SectionLabel = style({ color: MUTED, fontSize: 12, margin: '4px 0 0' });
export const SeatRow = style({
  display: 'flex',
  alignItems: 'center',
  gap: 10,
  minHeight: 38,
  padding: '4px 8px',
  borderRadius: 8,
  selectors: { '&[data-empty="true"]': { border: `1px dashed ${LINE}` } },
});
export const SmallAvatar = style([Avatar, { width: 28, height: 28, fontSize: 11 }]);
export const Grow = style({ flex: 1, minWidth: 0 });
export const Muted = style({ color: MUTED, fontSize: 12, lineHeight: 1.5 });
export const ErrorText = style({ color: game.Critical, fontSize: 12 });

/* Lobby. */
export const Lobby = style([
  LobbyScope,
  { width: '100%', height: '100%', overflowY: 'auto', background: SURFACE, color: INK },
]);
// The kit's top bar stays put while the lobby scrolls under it.
globalStyle(`${Lobby} > ${TopBar}`, { position: 'sticky', top: 0, zIndex: 1 });
export const LobbyInner = style({
  maxWidth: 760,
  margin: '0 auto',
  padding: '24px 16px 48px',
  display: 'flex',
  flexDirection: 'column',
  gap: 18,
});
export const LobbyHead = style({ display: 'flex', alignItems: 'center', gap: 12 });
export const List = style({
  display: 'flex',
  flexDirection: 'column',
  border: `1px solid ${LINE}`,
  borderRadius: forgeRadius.card,
  background: RAISED,
  overflow: 'hidden',
});
export const ListRow = style({
  display: 'flex',
  alignItems: 'center',
  gap: 12,
  padding: '12px 14px',
  background: 'none',
  border: 'none',
  borderTop: `1px solid ${LINE}`,
  color: INK,
  font: 'inherit',
  textAlign: 'left',
  cursor: 'pointer',
  selectors: {
    '&:first-child': { borderTop: 'none' },
    '&:hover': { background: game.RaisedHover },
    // A running game nobody has moved in for a while: still listed, but not as live.
    '&[data-idle="true"]': { opacity: 0.6 },
    '&:focus-visible': { outline: `2px solid ${ACCENT}`, outlineOffset: -2 },
  },
});
export const Tag = style({
  padding: '2px 8px',
  borderRadius: 999,
  border: `1px solid ${ACCENT}`,
  color: ACCENT,
  fontSize: 11,
});
export const Form = style({ display: 'flex', flexDirection: 'column', gap: 12 });
export const Field = style({ display: 'flex', flexDirection: 'column', gap: 6, color: MUTED });
export const Input = style({
  height: 40,
  padding: '0 12px',
  borderRadius: forgeRadius.control,
  border: 0,
  background: SURFACE,
  boxShadow: forgeInset(LINE),
  color: INK,
  font: 'inherit',
  outline: 'none',
  selectors: { '&:focus': { boxShadow: forgeInset(ACCENT, 2) } },
});
export const Choices = style({ display: 'flex', gap: 6, flexWrap: 'wrap' });

globalStyle(`${Sheet} details summary`, { cursor: 'pointer', color: MUTED });

/*
 * Truco at the bar: the photo fills the stage, the players sit on its chairs and the cards
 * lie on the plastic table.
 */
const SCENE = `${Felt}[data-scene="true"]`;
// Seat labels sit on a raised-graphite plate so they read on the busy photo.
const PLATE = forgeTint(RAISED, 80);
export const Scene = style({
  position: 'absolute',
  maxWidth: 'none',
  pointerEvents: 'none',
  userSelect: 'none',
});
export const SceneVira = style({
  position: 'absolute',
  zIndex: 2,
  transform: 'translate(-50%, -50%)',
});
export const ViraStack = style({
  display: 'grid',
  paddingTop: 'var(--vira-extension)',
  transform: 'rotate(90deg)',
});
export const PlayedIndex = style({
  marginLeft: 6,
  fontSize: 16,
});
globalStyle(`${PlacedName}[data-card-index="true"]`, { maxWidth: 'none', lineHeight: '20px' });
export const ViraFace = style({
  gridArea: '1 / 1',
  transform: 'translate(0, calc(-1 * var(--vira-extension))) rotate(-14deg)',
});
globalStyle(`${ViraFace} > ${Card}`, {
  boxShadow: 'inset 0 0 0 1px #a5714880, 2px 1px 1px #35130973, 4px 2px 5px #2b0d0766',
});
globalStyle(`${ViraFace} > ${Card}::after`, {
  content: '""',
  position: 'absolute',
  inset: 0,
  borderRadius: 'inherit',
  background:
    'linear-gradient(135deg, #fff2cb38, transparent 45%, #a2642424), repeating-linear-gradient(25deg, #9161300d 0 1px, transparent 1px 3px)',
  mixBlendMode: 'multiply',
  pointerEvents: 'none',
});
export const ViraDeck = style({
  gridArea: '1 / 1',
  display: 'grid',
});
// By the viewer's hand on a wide table the deck stands upright, and the vira lies under it the
// same way, swung out to the right from its foot so its corner index clears the deck.
globalStyle(`${SceneVira}[data-upright] ${ViraStack}`, { paddingTop: 0, transform: 'none' });
globalStyle(`${SceneVira}[data-upright] ${ViraFace}`, {
  transformOrigin: 'bottom left',
  transform: 'translate(calc(0.72 * var(--card-w)), calc(-0.2 * var(--card-w))) rotate(25deg)',
});
globalStyle(`${ViraDeck} > ${Card}`, {
  gridArea: '1 / 1',
  boxShadow: '0 1px 0 1px #e0c6a3, 2px 2px 3px #2b0d07a6',
});
globalStyle(`${ViraDeck} > ${Card}:first-child`, {
  transform: 'translate(2px, 3px)',
  boxShadow: '1px 0 0 #9f7654, 3px 1px 0 #d5b894, 6px 2px 5px #2b0d0799',
});
globalStyle(SCENE, { top: 0, overflow: 'hidden' });
globalStyle(`${Stage}:has(${SCENE})`, { background: '#2b170b' });
globalStyle(`${Screen}:has(${SCENE}) ${Bar}`, {
  background: 'linear-gradient(#1a0e07, #0f0805)',
  borderTopColor: '#5a2a14',
});
export const CardOnTable = style({
  position: 'relative',
  width: 'var(--card-w)',
  // Reserve the projected height so the label stays at the card's bottom edge.
  height: 'calc(var(--card-w) * 1.05)',
});
globalStyle(`${CardOnTable} > ${Card}`, {
  position: 'absolute',
  top: '50%',
  left: '50%',
  transform: 'translate(-50%, -50%) perspective(480px) rotateX(49deg) rotateZ(var(--tilt, 0deg))',
  boxShadow: '0 1px 1px 1px #2b0d07a8, 0 2px 3px #220b08b3',
});
globalStyle(`${CardOnTable} > ${Card}::after`, {
  content: '""',
  position: 'absolute',
  inset: 0,
  borderRadius: 'inherit',
  background: 'linear-gradient(150deg, #ffbf5910, #9c3d1b20)',
  mixBlendMode: 'multiply',
  pointerEvents: 'none',
});
globalStyle(`${SCENE} ${Placed}`, { gap: 2 });
globalStyle(`${SCENE} ${PlacedName}:not([data-win="true"])`, {
  background: '#2c140ce8',
  borderColor: 'transparent',
});
globalStyle(`${SCENE} ${PlacedName}[data-latest="true"]:not([data-win="true"])`, {
  borderColor: '#947247',
});
globalStyle(`${SCENE} ${Center}`, {
  padding: '10px 14px',
  borderRadius: 14,
  background: '#0b0d14b3',
  backdropFilter: 'blur(3px)',
  zIndex: 1,
});
globalStyle(`${SCENE} ${Avatar}`, {
  width: 54,
  height: 54,
  borderWidth: 3,
  // A quiet ring; ember only marks whose turn it is (below), so it means one thing.
  borderColor: forgeTint(INK, 35),
  background: 'radial-gradient(circle at 50% 32%, #34352f, #191a17)',
  fontSize: 17,
  fontWeight: 600,
  color: '#ecd9ac',
  boxShadow: '0 6px 15px #000c, inset 0 0 0 1px #00000055',
});
globalStyle(`${SCENE} ${Avatar}[data-turn="true"]`, { borderColor: ACCENT });
globalStyle(`${SCENE} ${Avatar}[data-empty="true"]`, {
  borderWidth: 2,
  borderStyle: 'dashed',
  borderColor: MUTED,
  background: forgeTint(SURFACE, 80),
  boxShadow: 'none',
});
globalStyle(`${SCENE} ${Avatar}[data-timed="true"]`, { borderColor: 'transparent' });
globalStyle(`${SCENE} ${Avatar}[data-play-turn="true"][data-timed="false"]`, {
  borderColor: TURN_GREEN,
});
const turnRingPulse = keyframes({
  '0%, 100%': { filter: 'drop-shadow(0 0 2px #98eb7c66)' },
  '45%': { filter: 'drop-shadow(0 0 7px #98eb7ce6)' },
});
globalStyle(`${Avatar}[data-play-turn="true"] ${Ring}`, {
  filter: 'drop-shadow(0 0 2px #98eb7c66)',
  '@media': {
    '(prefers-reduced-motion: no-preference)': { animation: `${turnRingPulse} 720ms ease-out` },
  },
});
globalStyle(`${Avatar}[data-play-turn="true"] ${RingFill}`, { stroke: TURN_GREEN });
globalStyle(`${SCENE} ${Ring}`, {
  inset: '50% auto auto 50%',
  width: 60,
  height: 60,
  transform: 'translate(-50%, -50%) rotate(-90deg)',
});
globalStyle(`${SCENE} ${SeatName}, ${SCENE} ${SeatSub}, ${SCENE} ${Pips}`, {
  borderRadius: forgeRadius.control,
  background: PLATE,
  boxShadow: forgeInset(LINE),
});
globalStyle(`${SCENE} ${SeatName}`, { padding: '1px 8px', ...forgeType.bodySm, color: INK });
globalStyle(`${SCENE} ${SeatSub}`, { padding: '0 6px', ...forgeType.caption, color: MUTED });
globalStyle(`${SCENE} ${SeatSub}[data-tone="gold"]`, { color: ACCENT });
globalStyle(`${SCENE} ${Pips}`, { padding: '3px 7px' });

// Upright, put the two score plaques side by side during decisions. A raise with
// a confirmation row can then sit entirely above the partner's seat.
const decision = `${Screen}[data-short="false"] ${Stage}[data-decision="true"]`;
const portrait = 'screen and (max-width: 470px)';
globalStyle(`${Screen} ${TopTitle}`, {
  '@media': { [portrait]: { flexBasis: 0 } },
});
globalStyle(`${SCENE} ${SeatName}`, {
  '@media': { [portrait]: { maxWidth: '26vw' } },
});
// Once the viewer's play is on the felt, the second button would cover that card.
globalStyle(`${TrucoPlayActions}[data-cover="true"]`, {
  '@media': { [portrait]: { top: 16, bottom: 'auto' } },
});
globalStyle(FAN, {
  '@media': { [portrait]: { bottom: 15 } },
});
globalStyle(`${SCENE} ${Placed}`, {
  '@media': { [portrait]: { scale: '0.92', transformOrigin: 'top left' } },
});
globalStyle(TrucoHandResult, {
  '@media': { [portrait]: { marginTop: -10 } },
});
globalStyle(`${decision} ${TrucoScoreboard}`, {
  '@media': {
    [portrait]: {
      inset: '6px 6px auto',
      display: 'flex',
      justifyContent: 'space-between',
      alignItems: 'start',
    },
  },
});
globalStyle(`${decision} ${HandTricksList}`, {
  '@media': { [portrait]: { vars: { '--card-w': '22px' } } },
});
globalStyle(`${decision} ${TrucoOverlays}[data-responding="true"]`, {
  '@media': { [portrait]: { top: 'min(146px, 17vh)' } },
});
globalStyle(`${decision} ${SCENE} ${Center}`, {
  '@media': { [portrait]: { width: '90%', maxWidth: 320 } },
});
globalStyle(`${decision} ${Pill}`, {
  '@media': { [portrait]: { minHeight: 44 } },
});
const narrow = 'screen and (max-width: 360px)';
globalStyle(`${Screen} ${Riscos}`, { '@media': { [narrow]: { display: 'none' } } });
globalStyle(`${Screen} ${Score}`, { '@media': { [narrow]: { padding: 5, gap: 2 } } });
globalStyle(`${SCENE} ${Seat}`, { '@media': { [narrow]: { gap: 1 } } });
globalStyle(`${SCENE} ${Avatar}`, {
  '@media': { [narrow]: { width: 32, height: 32, fontSize: 12 } },
});
globalStyle(`${SCENE} ${Ring}`, { '@media': { [narrow]: { width: 36, height: 36 } } });
globalStyle(`${SCENE} ${Seat}[data-across="false"]:has(${Pips})`, {
  '@media': { [narrow]: { marginTop: -28 } },
});
globalStyle(`${decision} ${TrucoOverlays}[data-responding="true"]`, {
  '@media': { [narrow]: { top: 96 } },
});
globalStyle(`${decision} ${HandTricksList}`, {
  '@media': { [narrow]: { vars: { '--card-w': '12px' } } },
});
globalStyle(TrucoCall, { '@media': { [narrow]: { gap: 4, padding: 4 } } });
globalStyle(TrucoPlayActions, { '@media': { [narrow]: { top: 16, bottom: 'auto' } } });

// On short screens phoneScene keeps this left column clear of the four seats.
const short = `${Screen}[data-short="true"]`;
globalStyle(`${short} ${Stage}`, { minHeight: 0 });
globalStyle(`${short} ${TopBar} button`, { height: 40 });
globalStyle(`${short} ${TrucoScoreboard}`, {
  top: 6,
  left: 6,
  width: 120,
  gap: 4,
});
globalStyle(`${short} ${Score}`, {
  width: '100%',
  gap: 2,
  padding: '5px 8px',
});
globalStyle(`${short} ${ScoreRow}`, {
  gridTemplateColumns: '1fr auto',
  gap: 4,
  minHeight: 20,
});
globalStyle(`${short} ${ScoreNum}`, { fontSize: 18 });
globalStyle(`${short} ${ScoreTeam}`, { fontSize: 13 });
globalStyle(`${short} ${Riscos}`, { display: 'none' });
globalStyle(`${short} ${HandTricks}`, { width: '100%', padding: 5 });
globalStyle(`${short} ${HandTricksList}`, { vars: { '--card-w': '25px' } });
// The persistent trick list already shows the winners. Keep live announcements for readers.
const announceOnly = {
  position: 'absolute',
  width: 1,
  height: 1,
  overflow: 'hidden',
  clipPath: 'inset(50%)',
} as const;
globalStyle(`${short} ${TrickResults}`, announceOnly);
globalStyle(`${decision} ${TrucoOverlays}[data-responding="true"] ${TrickResults}`, {
  '@media': { [portrait]: announceOnly },
});

globalStyle(`${short} ${SCENE} ${Seat}`, { gap: 1, width: 84 });
globalStyle(`${short} ${SCENE} ${Avatar}`, { width: 34, height: 34, fontSize: 12 });
globalStyle(`${short} ${SCENE} ${Ring}`, { width: 38, height: 38 });
globalStyle(`${short} ${SCENE} ${SeatName}`, {
  fontSize: 12,
  lineHeight: '15px',
  padding: '1px 5px',
  maxWidth: '100%',
});
globalStyle(`${short} ${SCENE} ${PlacedName}`, {
  maxWidth: '9vw',
  padding: '0 3px',
  lineHeight: '15px',
});
globalStyle(`${short} ${PlayedIndex}`, { marginLeft: 3, fontSize: 12 });
globalStyle(`${short} ${SCENE} ${SeatSub}`, { lineHeight: '14px', fontSize: 11 });
globalStyle(`${short} ${Pips}`, { padding: '2px 5px' });
globalStyle(`${short} ${Pip}`, { width: 5, height: 5 });
globalStyle(`${short} ${SCENE} ${Seat}[data-across="true"]`, {
  display: 'grid',
  gridTemplateColumns: 'auto minmax(0, auto)',
  justifyContent: 'center',
  alignContent: 'center',
  justifyItems: 'center',
  columnGap: 5,
  width: 160,
});
globalStyle(`${short} ${Seat}[data-across="true"] ${Avatar}`, { gridArea: '1 / 1 / 4' });
globalStyle(`${short} ${SeatCards}`, {
  position: 'absolute',
  left: '50%',
  top: 60,
  transform: 'translateX(-50%)',
  vars: { '--card-w': '42px' },
});

// All actions share the right side so a decision never covers the cards.
const phoneCall = `${short} ${TrucoOverlays}[data-responding="true"]`;
globalStyle(`${short} ${TrucoPlayActions}, ${phoneCall}`, {
  top: '50%',
  bottom: 'auto',
  left: '85%',
  transform: 'translate(-50%, -50%)',
  width: 'calc(30% - 12px)',
  alignItems: 'center',
  flexDirection: 'column',
});
globalStyle(`${short} ${TrucoAsk}`, { justifyContent: 'center', minWidth: '75%' });
// Keep a long caller's name from widening the grid and pushing the buttons off screen.
globalStyle(`${phoneCall}, ${short} ${TrucoCall}`, {
  gridTemplateColumns: 'minmax(0, 1fr)',
});
globalStyle(`${short} ${TrucoCall}`, { padding: 7, gap: 5 });
globalStyle(`${short} ${TrucoCallHeader} > div`, {
  minWidth: 0,
  whiteSpace: 'nowrap',
  textOverflow: 'ellipsis',
  overflow: 'hidden',
});
globalStyle(`${short} ${TrucoCallDetail}`, { overflow: 'hidden', textOverflow: 'ellipsis' });
globalStyle(`${short} ${TrucoCallOption}`, { flexBasis: '100%', padding: 3 });
globalStyle(`${short} ${TrucoCallOption}[data-partner-vote]`, {
  gridAutoFlow: 'column',
  alignItems: 'center',
});
globalStyle(`${short} ${TrucoCallHint}`, { lineHeight: '13px' });
globalStyle(`${short} ${TrucoHandResult}`, { transform: 'translate(-50%, -50%)' });
globalStyle(`${short} ${SCENE} ${Center}, ${short} ${TrucoHandResult}, ${short} ${MatchResult}`, {
  width: 'calc(30% - 12px)',
  maxWidth: 'none',
  padding: 8,
});
globalStyle(`${short} ${Pill}`, { minHeight: 44 });
