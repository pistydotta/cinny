import { style } from '@vanilla-extract/css';
import { toRem } from 'folds';
import { forgeInset, forgeRadius, forgeSpace, forgeType } from '../../../forge-theme/tokens';
import { game } from '../../ui/gameTheme.css';
import { tint } from '../../ui/tint';

const field = {
  height: toRem(38),
  borderRadius: forgeRadius.control,
  border: 0,
  backgroundColor: game.Bg,
  boxShadow: forgeInset(game.Line),
  color: game.Ink,
  ...forgeType.body,
  padding: `0 ${toRem(10)}`,
  outline: 'none',
  minWidth: 0,
  selectors: { '&:focus': { boxShadow: forgeInset(game.Accent, 2) } },
} as const;

export const TextInput = style(field);

export const Select = style({ ...field, cursor: 'pointer' });

export const ScoreInput = style({
  ...field,
  width: toRem(64),
  textAlign: 'center',
  fontVariantNumeric: 'tabular-nums',
});

export const EntryRow = style({
  display: 'grid',
  gridTemplateColumns: `${toRem(24)} minmax(0, 1fr) minmax(0, ${toRem(220)}) auto`,
  alignItems: 'center',
  gap: forgeSpace.S200,
});

export const Seed = style({
  ...forgeType.caption,
  color: game.Muted,
  textAlign: 'right',
  fontVariantNumeric: 'tabular-nums',
});

export const Check = style({
  display: 'inline-flex',
  alignItems: 'center',
  gap: forgeSpace.S200,
  ...forgeType.body,
  cursor: 'pointer',
});

// The bracket: one column per round, scrolled sideways on a phone.
export const Bracket = style({
  display: 'flex',
  gap: forgeSpace.S400,
  overflowX: 'auto',
  paddingBottom: forgeSpace.S200,
});

export const Round = style({
  display: 'flex',
  flexDirection: 'column',
  justifyContent: 'space-around',
  gap: forgeSpace.S300,
  minWidth: toRem(220),
  flex: `1 0 ${toRem(220)}`,
});

export const RoundTitle = style({
  ...forgeType.overline,
  color: game.Muted,
  textTransform: 'uppercase',
  textAlign: 'center',
});

export const Match = style({
  display: 'flex',
  flexDirection: 'column',
  padding: forgeSpace.S100,
  border: 0,
  borderRadius: forgeRadius.control,
  background: game.Raised,
  boxShadow: forgeInset(game.Line),
  color: game.Ink,
  font: 'inherit',
  textAlign: 'left',
  selectors: {
    'button&': { cursor: 'pointer' },
    'button&:hover': { background: game.RaisedHover },
    '&[data-state="ready"]': { boxShadow: forgeInset(game.Accent) },
    '&[data-state="bye"]': { opacity: 0.6 },
  },
});

export const Side = style({
  display: 'flex',
  alignItems: 'center',
  gap: forgeSpace.S200,
  padding: `${toRem(4)} ${forgeSpace.S200}`,
  ...forgeType.bodySm,
  selectors: {
    '&[data-won="true"]': { fontWeight: 700 },
    '&[data-lost="true"]': { color: game.Muted },
  },
});

export const SideName = style({
  flexGrow: 1,
  minWidth: 0,
  overflow: 'hidden',
  textOverflow: 'ellipsis',
  whiteSpace: 'nowrap',
});

export const Goals = style({
  fontVariantNumeric: 'tabular-nums',
  minWidth: toRem(16),
  textAlign: 'right',
});

export const Pens = style({
  ...forgeType.caption,
  color: game.Muted,
  fontVariantNumeric: 'tabular-nums',
});

export const NoShirt = style({
  flexShrink: 0,
  width: toRem(18),
  height: toRem(20),
  borderRadius: `${toRem(4)} ${toRem(4)} ${toRem(2)} ${toRem(2)}`,
  boxShadow: forgeInset(game.Line),
});

export const Podium = style({
  display: 'flex',
  flexWrap: 'wrap',
  alignItems: 'center',
  gap: forgeSpace.S400,
  padding: forgeSpace.S400,
  borderRadius: forgeRadius.card,
  background: tint(game.Money, 14),
  boxShadow: forgeInset(game.Money),
});

export const PodiumPlace = style({
  display: 'flex',
  alignItems: 'center',
  gap: forgeSpace.S200,
  ...forgeType.title,
});

export const PodiumSmall = style({ ...forgeType.body, color: game.Muted });

export const ResultRow = style({
  display: 'grid',
  gridTemplateColumns: `minmax(0, 1fr) auto auto auto minmax(0, 1fr)`,
  alignItems: 'center',
  gap: forgeSpace.S200,
  ...forgeType.body,
});

export const ResultName = style({
  overflow: 'hidden',
  textOverflow: 'ellipsis',
  whiteSpace: 'nowrap',
});

export const ResultNameEnd = style([ResultName, { textAlign: 'right' }]);

export const ErrorText = style({ ...forgeType.bodySm, color: game.Critical });

// The app resets the native look of inputs, so the checkbox is drawn here.
export const CheckInput = style({
  appearance: 'none',
  WebkitAppearance: 'none',
  width: toRem(18),
  height: toRem(18),
  flexShrink: 0,
  margin: 0,
  borderRadius: forgeRadius.control,
  border: `2px solid ${game.Muted}`,
  background: 'transparent',
  cursor: 'pointer',
  selectors: {
    '&:checked': {
      borderColor: game.Accent,
      background: `${
        game.Accent
      } url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 16 16'%3E%3Cpath d='M3.5 8.5l3 3 6-7' fill='none' stroke='white' stroke-width='2.4' stroke-linecap='round' stroke-linejoin='round'/%3E%3C/svg%3E") center / ${toRem(
        14
      )} no-repeat`,
    },
  },
});
