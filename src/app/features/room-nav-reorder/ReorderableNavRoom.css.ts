import { style } from '@vanilla-extract/css';
import { color, toRem } from 'folds';
import { forgeColor } from '../forge-theme/forgeColor.css';
import { forgeInset, forgeRadius, forgeSpace, forgeType } from '../forge-theme/tokens';

// The line where the room will land, inside the row so the next row can't cover it. Ember, as
// every choice is: green means status here.
export const ReorderableNavRoom = style({
  position: 'relative',
  selectors: {
    '&[data-dragging=true]': {
      opacity: 0.4,
    },
    '&[data-drop-edge]::after': {
      content: '',
      position: 'absolute',
      left: forgeSpace.S200,
      right: forgeSpace.S200,
      height: toRem(2),
      borderRadius: toRem(1),
      backgroundColor: forgeColor.Ember.Main,
      pointerEvents: 'none',
      zIndex: 1,
    },
    '&[data-drop-edge=top]::after': {
      top: 0,
    },
    '&[data-drop-edge=bottom]::after': {
      bottom: 0,
    },
  },
});

// What follows the pointer while dragging: the room's name on a solid chip.
export const DragPreview = style({
  ...forgeType.bodySm,
  fontWeight: 600,
  maxWidth: toRem(220),
  overflow: 'hidden',
  whiteSpace: 'nowrap',
  textOverflow: 'ellipsis',
  padding: `${forgeSpace.S100} ${forgeSpace.S300}`,
  borderRadius: forgeRadius.control,
  color: color.Surface.OnContainer,
  backgroundColor: color.Surface.Container,
  boxShadow: forgeInset(forgeColor.Ember.Main),
});
