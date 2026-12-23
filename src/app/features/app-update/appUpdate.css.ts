import { style } from '@vanilla-extract/css';
import { color, config, toRem } from 'folds';
import { forgeColor } from '../forge-theme/forgeColor.css';

// Too narrow for one line, and touched with a finger.
const PHONE = 'screen and (max-width: 600px)';

// One line across the top of the app, over a hairline, like the encryption banner: it covers
// nothing and stays until the person updates or closes it.
export const Strip = style({
  minHeight: toRem(36),
  padding: `0 ${config.space.S300} 0 ${config.space.S400}`,
  gap: config.space.S200,
  backgroundColor: color.Surface.Container,
  color: color.Surface.OnContainer,
  borderBottom: `${config.borderWidth.B300} solid ${color.Surface.ContainerLine}`,
  '@media': { [PHONE]: { minHeight: toRem(52), paddingRight: 0 } },
});

export const Icon = style({ color: forgeColor.Ember.Main, flexShrink: 0 });

export const Text = style({
  flex: 1,
  minWidth: 0,
  overflow: 'hidden',
  textOverflow: 'ellipsis',
  whiteSpace: 'nowrap',
  '@media': { [PHONE]: { whiteSpace: 'normal' } },
});

export const Hint = style({ color: forgeColor.Text.Secondary });

// A short button: the strip is one line of text, not a toolbar.
export const Update = style({
  height: toRem(26),
  paddingBlock: 0,
  flexShrink: 0,
  '@media': { [PHONE]: { height: toRem(44) } },
});

// As tall as the Update button beside it, and quieter than the text until it's pointed at.
export const Close = style({
  width: toRem(26),
  height: toRem(26),
  color: forgeColor.Text.Secondary,
  flexShrink: 0,
  '@media': { [PHONE]: { width: toRem(44), height: toRem(44) } },
  selectors: { '&:hover, &:focus-visible': { color: color.Surface.OnContainer } },
});
