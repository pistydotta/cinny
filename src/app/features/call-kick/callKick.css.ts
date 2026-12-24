import { style } from '@vanilla-extract/css';
import { color, config } from 'folds';
import { forgeColor } from '../forge-theme/forgeColor.css';
import { forgeInset, forgeRadius, forgeType } from '../forge-theme/tokens';

// On the page you land on when someone takes you out of the call, above the controls. The card behind it is SurfaceVariant.
export const Notice = style({
  width: '100%',
  display: 'grid',
  justifyItems: 'center',
  gap: config.space.S100,
  padding: config.space.S300,
  borderRadius: forgeRadius.card,
  backgroundColor: color.Surface.Container,
  boxShadow: forgeInset(color.Surface.ContainerLine),
  color: color.Surface.OnContainer,
  textAlign: 'center',
  overflowWrap: 'anywhere',
});

export const NoticeTitle = style({ ...forgeType.bodySm, fontWeight: 600, margin: 0 });

export const NoticeLine = style({
  ...forgeType.bodySm,
  margin: 0,
  color: forgeColor.Text.Secondary,
});

export const NoticeTime = style({
  ...forgeType.title,
  margin: 0,
  fontVariantNumeric: 'tabular-nums',
});
