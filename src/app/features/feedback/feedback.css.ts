import { style, globalStyle } from '@vanilla-extract/css';
import { color, toRem } from 'folds';
import { forgeColor } from '../forge-theme/forgeColor.css';
import { forgeRadius, forgeType, forgeSpace as space, forgeTint } from '../forge-theme/tokens';

const accent = forgeColor.Ember.Main;
const narrow = '(max-width: 520px)';
const outline = `1px solid ${color.SurfaceVariant.ContainerLine}`;

export const Form = style({
  display: 'grid',
  gridTemplateColumns: 'minmax(0, 1fr)',
  gap: space.S500,
});
export const Types = style({
  margin: 0,
  padding: 0,
  border: 0,
  minWidth: 0,
  display: 'grid',
  gridTemplateColumns: 'repeat(3, minmax(0,1fr))',
  gap: space.S200,
});
export const Label = style({ ...forgeType.body, fontWeight: 600, padding: 0 });
globalStyle(`${Types} legend`, { marginBottom: space.S200 });
export const Choice = style({
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  gap: space.S200,
  position: 'relative',
  border: outline,
  borderRadius: forgeRadius.settings,
  backgroundColor: color.SurfaceVariant.Container,
  minHeight: toRem(48),
  ...forgeType.body,
  fontWeight: 600,
  cursor: 'pointer',
  selectors: {
    '&:hover': { backgroundColor: color.SurfaceVariant.ContainerHover },
    '&:has(:checked)': {
      borderColor: accent,
      backgroundColor: forgeTint(accent, 12),
      color: accent,
    },
    '&:has(:focus-visible)': { outline: `2px solid ${accent}`, outlineOffset: 2 },
    '&:has(:disabled)': { cursor: 'default', opacity: 0.65 },
  },
  '@media': {
    [narrow]: {
      flexDirection: 'column',
      paddingBlock: space.S200,
      ...forgeType.bodySm,
      fontWeight: 600,
      gap: space.S100,
    },
  },
});
globalStyle(`${Choice} input`, {
  position: 'absolute',
  inset: 0,
  margin: 0,
  width: '100%',
  height: '100%',
  opacity: 0,
  cursor: 'inherit',
});
export const Group = style({
  display: 'flex',
  flexDirection: 'column',
  gap: space.S200,
  minWidth: 0,
});
export const Line = style({
  display: 'flex',
  justifyContent: 'space-between',
  alignItems: 'center',
  gap: space.S200,
});
export const Hint = style({ ...forgeType.bodySm, color: forgeColor.Text.Secondary });
export const Attachment = style({
  border: `1px dashed ${color.Secondary.ContainerLine}`,
  borderRadius: forgeRadius.settings,
  selectors: {
    '&:hover, &[data-dragging=true]': {
      borderColor: accent,
      backgroundColor: forgeTint(accent, 6),
    },
  },
});
export const Drop = style({
  width: '100%',
  background: 'transparent',
  color: 'inherit',
  border: 0,
  font: 'inherit',
  ...forgeType.body,
  fontWeight: 600,
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'center',
  gap: space.S100,
  padding: space.S400,
  cursor: 'pointer',
});
globalStyle(`${Drop} > svg`, { color: forgeColor.Text.Secondary, marginBottom: space.S100 });
export const Preview = style({
  display: 'flex',
  alignItems: 'center',
  gap: space.S400,
  padding: space.S300,
  '@media': { [narrow]: { alignItems: 'start', gap: space.S200 } },
});
globalStyle(`${Preview} img`, {
  objectFit: 'contain',
  backgroundColor: color.Background.Container,
  width: 'min(30%,8rem)',
  height: toRem(90),
  borderRadius: forgeRadius.card,
});
export const File = style({
  display: 'flex',
  flexDirection: 'column',
  gap: space.S100,
  minWidth: 0,
  ...forgeType.body,
});
globalStyle(`${File} strong`, {
  overflow: 'hidden',
  whiteSpace: 'nowrap',
  textOverflow: 'ellipsis',
});
export const Action = style({
  display: 'flex',
  alignItems: 'center',
  gap: space.S100,
  padding: space.S200,
  cursor: 'pointer',
  background: 'transparent',
  border: outline,
  borderRadius: forgeRadius.settings,
  color: 'inherit',
  ...forgeType.bodySm,
  fontWeight: 600,
  ':hover': { backgroundColor: color.SurfaceVariant.ContainerHover },
});
export const Footer = style({
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'flex-end',
  gap: space.S300,
  flexWrap: 'wrap',
});
globalStyle(`${Footer} > button`, { '@media': { [narrow]: { width: '100%' } } });
