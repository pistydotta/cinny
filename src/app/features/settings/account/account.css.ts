import { globalStyle, style } from '@vanilla-extract/css';
import { color, toRem } from 'folds';
import { forgeColor } from '../../forge-theme/forgeColor.css';
import { forgeSpace as space, forgeType } from '../../forge-theme/tokens';
import { narrowQuery as narrow } from '../../settings-shell/narrow';

export const Profile = style({
  display: 'flex',
  alignItems: 'center',
  gap: space.S500,
  paddingBottom: space.S500,
  borderBottom: `1px solid ${color.Surface.ContainerLine}`,
  '@media': { [narrow]: { flexWrap: 'wrap', gap: space.S400 } },
});
export const Picture = style({
  selectors: { '&&': { width: toRem(72), height: toRem(72), flexShrink: 0 } },
});
export const Initials = style({ ...forgeType.title });
export const Identity = style({
  flex: '1 1 0',
  minWidth: 0,
  overflowWrap: 'anywhere',
  ...forgeType.bodySm,
  color: forgeColor.Text.Secondary,
});
export const Name = style({
  margin: 0,
  ...forgeType.title,
  color: color.Surface.OnContainer,
});
export const Id = style({ display: 'flex', alignItems: 'center', gap: space.S100 });
globalStyle(`${Id} > button`, { flexShrink: 0 });
export const Bio = style({ margin: 0, whiteSpace: 'pre-wrap' });
export const Edit = style({
  flexShrink: 0,
  '@media': { [narrow]: { width: '100%' } },
});
export const PasswordForm = style({
  width: toRem(400),
  maxWidth: '100%',
  '@media': { [narrow]: { width: '100%' } },
});
