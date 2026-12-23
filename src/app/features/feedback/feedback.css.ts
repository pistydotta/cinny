import { style, globalStyle } from '@vanilla-extract/css';
import { color, toRem } from 'folds';
import { forgeColor } from '../forge-theme/forgeColor.css';
import { forgeRadius, forgeType, forgeSpace as space } from '../forge-theme/tokens';

const narrow = '(max-width: 520px)';

export const Form = style({
  display: 'flex',
  flexDirection: 'column',
  gap: space.S300,
  borderRadius: forgeRadius.control,
  selectors: {
    '&[data-dragging=true]': { outline: `2px dashed ${forgeColor.Ember.Main}`, outlineOffset: 6 },
  },
});
globalStyle(`${Form} > [role=radiogroup]`, {
  alignSelf: 'flex-start',
  '@media': { [narrow]: { alignSelf: 'stretch' } },
});
globalStyle(`${Form} [role=radio]`, { '@media': { [narrow]: { flexGrow: 1 } } });
export const Hint = style({ ...forgeType.bodySm, color: forgeColor.Text.Secondary });
export const Preview = style({ display: 'flex', alignItems: 'center', gap: space.S300 });
globalStyle(`${Preview} img`, {
  objectFit: 'contain',
  backgroundColor: color.Background.Container,
  width: toRem(96),
  height: toRem(64),
  borderRadius: forgeRadius.control,
});
export const File = style({
  display: 'flex',
  flexDirection: 'column',
  flexGrow: 1,
  minWidth: 0,
  ...forgeType.body,
});
globalStyle(`${File} strong`, {
  overflow: 'hidden',
  whiteSpace: 'nowrap',
  textOverflow: 'ellipsis',
});
export const Footer = style({
  display: 'flex',
  alignItems: 'center',
  gap: space.S300,
  flexWrap: 'wrap',
});
export const Send = style({
  marginLeft: 'auto',
  '@media': { [narrow]: { width: '100%' } },
});

// After sending: what happened, and the way to send another.
export const Sent = style({
  display: 'flex',
  alignItems: 'center',
  gap: space.S300,
  flexWrap: 'wrap',
  minHeight: toRem(96),
});
export const SentIcon = style({ flexShrink: 0, color: color.Success.Main });
export const SentText = style({
  display: 'flex',
  flexDirection: 'column',
  gap: toRem(2),
  flex: `1 1 ${toRem(220)}`,
  minWidth: 0,
  ...forgeType.body,
});
