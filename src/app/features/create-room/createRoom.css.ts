import { globalStyle, style } from '@vanilla-extract/css';
import { toRem } from 'folds';
import { Close, panel } from '../forge-theme/forgeDialog.css';
import { forgeColor } from '../forge-theme/forgeColor.css';

export const Panel = style([
  panel({ size: 'md' }),
  {
    maxWidth: toRem(440),
    scrollbarWidth: 'thin',
    scrollbarColor: `${forgeColor.Text.Faint} transparent`,
  },
]);

globalStyle(`${Panel} h2`, {
  overflow: 'hidden',
  display: '-webkit-box',
  WebkitLineClamp: 2,
  WebkitBoxOrient: 'vertical',
  overflowWrap: 'anywhere',
});

export const Space = style({ color: forgeColor.Text.Secondary });

globalStyle(`${Panel} ${Close}`, {
  '@media': {
    'screen and (max-width: 600px)': { width: toRem(44), height: toRem(44), margin: toRem(-6) },
  },
});

export const Actions = style({ paddingTop: toRem(8), flexWrap: 'wrap' });
globalStyle(`${Actions} button`, {
  height: toRem(36),
  '@media': { 'screen and (max-width: 600px)': { minHeight: toRem(44) } },
});
