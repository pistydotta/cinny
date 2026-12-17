import { globalStyle, style } from '@vanilla-extract/css';
import { color } from 'folds';
import { forgeColor } from '../../forge-theme/forgeColor.css';
import { forgeSpace, forgeType } from '../../forge-theme/tokens';

export const Credits = style({ margin: 0, padding: 0, listStyle: 'none' });
globalStyle(`${Credits} > li`, {
  display: 'flex',
  gap: forgeSpace.S200,
  justifyContent: 'space-between',
  alignItems: 'center',
  paddingBlock: forgeSpace.S300,
});
globalStyle(`${Credits} > li:first-child`, { paddingTop: 0 });
globalStyle(`${Credits} > li + li`, { borderTop: `1px solid ${color.Surface.ContainerLine}` });
globalStyle(`${Credits} div`, { display: 'grid', gap: forgeSpace.S100, overflowWrap: 'anywhere' });
globalStyle(`${Credits} div a:first-child`, {
  ...forgeType.body,
  fontWeight: 600,
  color: color.Surface.OnContainer,
});
globalStyle(`${Credits} div a + a`, { ...forgeType.bodySm, color: forgeColor.Text.Secondary });
globalStyle(`${Credits} li > a`, { whiteSpace: 'nowrap', ...forgeType.bodySm, fontWeight: 600 });
globalStyle(`${Credits} a:hover`, { textDecoration: 'underline' });
