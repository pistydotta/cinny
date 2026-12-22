import { globalStyle, style } from '@vanilla-extract/css';
import { color, toRem } from 'folds';
import { forgeColor } from '../forge-theme/forgeColor.css';
import { forgeType } from '../forge-theme/tokens';

const phone = 'screen and (max-width: 600px)';
export const Form = style({
  display: 'flex',
  flexDirection: 'column',
  flexShrink: 0,
  gap: toRem(16),
  ...forgeType.body,
  '@media': { [phone]: { gap: toRem(10) } },
});

export const Field = style({
  display: 'flex',
  flexDirection: 'column',
  gap: toRem(6),
});

export const Label = style({ ...forgeType.caption, color: forgeColor.Text.Secondary });
export const Hint = style({ ...forgeType.bodySm, color: forgeColor.Text.Secondary });
export const Error = style({ ...forgeType.bodySm, color: color.Critical.Main });

export const Type = style({ alignSelf: 'flex-start' });
globalStyle(`${Field} [role=radio]`, {
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  gap: toRem(6),
  height: 'auto',
  minHeight: toRem(28),
  '@media': { [phone]: { minHeight: toRem(44) } },
});
globalStyle(`${Field} > [role=radiogroup] > button`, {
  flex: 1,
  padding: `0 ${toRem(6)}`,
  textWrap: 'balance',
});
globalStyle(`${Field} svg`, { flexShrink: 0 });
globalStyle(`${Form} input[type=search]::placeholder`, {
  color: forgeColor.Text.Secondary,
  opacity: 1,
});

export const Members = style({
  selectors: {
    '&&': {
      maxHeight: toRem(182),
      overflowY: 'auto',
      scrollbarWidth: 'thin',
      scrollbarColor: `${forgeColor.Text.Faint} transparent`,
      '@media': { [phone]: { maxHeight: toRem(134) } },
    },
  },
});
export const Member = style({
  selectors: {
    '&&': {
      gap: toRem(10),
      minHeight: toRem(36),
      '@media': { [phone]: { minHeight: toRem(44) } },
    },
  },
});
export const Check = style({
  width: toRem(16),
  height: toRem(16),
  margin: 0,
  flexShrink: 0,
  cursor: 'pointer',
});
globalStyle(`${Check} input[type=checkbox]:checked`, {
  backgroundColor: forgeColor.Ember.Main,
});
globalStyle(`${Check} input[type=checkbox]:checked + svg`, { color: forgeColor.Ember.OnMain });
export const Name = style({ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' });

export const AddTopic = style({
  display: 'flex',
  alignItems: 'center',
  alignSelf: 'flex-start',
  gap: toRem(6),
  border: 0,
  padding: 0,
  background: 'transparent',
  color: forgeColor.Ember.Main,
  cursor: 'pointer',
  font: 'inherit',
  fontWeight: 600,
  selectors: { '&:hover': { textDecoration: 'underline' } },
  '@media': { [phone]: { minHeight: toRem(44) } },
});
export const Encryption = style({
  display: 'flex',
  alignItems: 'center',
  gap: toRem(16),
  paddingTop: toRem(16),
  borderTop: `1px solid ${color.Surface.ContainerLine}`,
  cursor: 'pointer',
});
export const Details = style({
  display: 'flex',
  flexDirection: 'column',
  flex: 1,
  gap: toRem(2),
  fontWeight: 600,
});
