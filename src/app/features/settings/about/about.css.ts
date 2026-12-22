import { globalStyle, style } from '@vanilla-extract/css';
import { color } from 'folds';
import { forgeColor } from '../../forge-theme/forgeColor.css';
import { forgeSpace, forgeType } from '../../forge-theme/tokens';

export const Credit = style({
  display: 'flex',
  gap: forgeSpace.S200,
  justifyContent: 'space-between',
  alignItems: 'center',
});
globalStyle(`${Credit} > div`, { display: 'grid', minWidth: 0, overflowWrap: 'anywhere' });
globalStyle(`${Credit} > div > a`, { ...forgeType.bodySm, color: forgeColor.Text.Secondary });
globalStyle(`${Credit} > div > a:first-child`, {
  ...forgeType.body,
  fontWeight: 600,
  color: color.Surface.OnContainer,
});
globalStyle(`${Credit} > a`, { whiteSpace: 'nowrap', ...forgeType.bodySm, fontWeight: 600 });
globalStyle(`${Credit} a:hover`, { textDecoration: 'underline' });
