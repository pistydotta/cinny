import { style } from '@vanilla-extract/css';
import { toRem } from 'folds';
import { forgeInset, forgeRadius, forgeType } from '../../forge-theme/tokens';
import { game, LobbyScope } from '../ui/gameTheme.css';

// One bordered panel of compact rows with hairlines between them (docs/design-direction.md).
export const List = style({
  display: 'flex',
  flexDirection: 'column',
  borderRadius: forgeRadius.card,
  boxShadow: forgeInset(game.Line),
  backgroundColor: game.Raised,
  color: game.Ink,
});

export const Row = style({
  display: 'flex',
  alignItems: 'center',
  gap: toRem(10),
  minHeight: toRem(52),
  padding: `${toRem(8)} ${toRem(12)}`,
  selectors: { '& + &': { borderTop: `1px solid ${game.Line}` } },
  '@media': { 'screen and (max-width: 600px)': { flexWrap: 'wrap' } },
});

export const Face = style({ flexShrink: 0, borderRadius: forgeRadius.round, overflow: 'hidden' });

export const Text = style({
  display: 'flex',
  flexDirection: 'column',
  flexGrow: 1,
  minWidth: 0,
});

export const Title = style({ ...forgeType.body, overflowWrap: 'anywhere' });
export const From = style({ fontWeight: 700 });

export const Detail = style({ ...forgeType.caption, color: game.Muted, overflowWrap: 'anywhere' });

export const Actions = style({ display: 'flex', gap: toRem(6), flexShrink: 0, marginLeft: 'auto' });

export const Error = style({
  ...forgeType.caption,
  color: game.Critical,
  padding: `0 ${toRem(12)} ${toRem(8)}`,
});

export const Header = style({
  display: 'flex',
  alignItems: 'center',
  gap: toRem(8),
  ...forgeType.heading,
});

export const Count = style({
  display: 'inline-flex',
  alignItems: 'center',
  justifyContent: 'center',
  minWidth: toRem(20),
  height: toRem(20),
  padding: `0 ${toRem(6)}`,
  borderRadius: forgeRadius.pill,
  backgroundColor: game.Accent,
  color: game.OnAccent,
  ...forgeType.caption,
  fontWeight: 800,
});

// Lobbies differ in where they set the game colours; the list brings the lobby's own.
export const Section = style([
  LobbyScope,
  { display: 'flex', flexDirection: 'column', gap: toRem(10) },
]);
