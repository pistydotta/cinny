import { globalStyle } from '@vanilla-extract/css';
import { color } from 'folds';
import * as sidebarCss from '../../components/sidebar/Sidebar.css';
import * as userAvatarCss from '../../components/user-avatar/UserAvatar.css';
import { forgeColor } from './forgeColor.css';
import { forgeInset, forgeRadius } from './tokens';

// The shape rule from docs/design-direction.md: people are round, places and controls are square.
// Forge's radii turned every folds Avatar into a 4px square, people included, while the call and
// live code drew circles; this settles it in one place. The theme-class prefix outranks the radius
// class folds puts on Avatar.
const themes = ['.light-theme', '.dark-theme'];

// A person's picture is always UserAvatar. It and the folds Avatar (or rail button) holding it
// take the circle, so its focus ring and presence badge follow the same shape.
const person = userAvatarCss.UserAvatar;
globalStyle(themes.flatMap((t) => [`${t} .${person}`, `${t} :has(> .${person})`]).join(', '), {
  borderRadius: forgeRadius.round,
});

// Spaces and the rail's tabs (Home, Friends, Games…) are places: a squircle, so they stay apart
// from people's circles. Upstream made them circles in dark mode only.
const railTab = sidebarCss.SidebarAvatar({ outlined: true }).split(' ').pop();
globalStyle(
  themes
    .flatMap((t) => [`${t} .${sidebarCss.SidebarSpaceAvatar}`, `${t} button.${railTab}`])
    .join(', '),
  { borderRadius: forgeRadius.rail }
);

// A space's initials tile had a hairline of its own (an inline style in RoomAvatar) that the
// rail's other tabs don't: it shows only on hover, and the open space gets an ember ring. The
// ring is drawn over the button so a space's picture doesn't hide it.
const space = sidebarCss.SidebarSpaceAvatar;
const activeItem = sidebarCss.SidebarItem({ active: true }).split(' ').pop();
globalStyle(`.${space} > *`, { boxShadow: 'none !important' });
globalStyle(`.dark-theme .${space} > *`, {
  backgroundColor: `color-mix(in srgb, ${color.SurfaceVariant.Container} 75%, ${color.Background.Container}) !important`,
  transition: 'background-color 120ms',
});
globalStyle(`.dark-theme .${space}:hover > *`, {
  backgroundColor: `${color.SurfaceVariant.ContainerHover} !important`,
});
globalStyle(`.${space}::after`, {
  content: '',
  position: 'absolute',
  inset: 0,
  borderRadius: 'inherit',
  pointerEvents: 'none',
  transition: 'box-shadow 120ms',
});
globalStyle(`.${space}:hover::after`, {
  boxShadow: forgeInset(color.SurfaceVariant.ContainerLine),
});
globalStyle(`.${activeItem} .${space}::after`, {
  boxShadow: forgeInset(forgeColor.Ember.Main, 2),
});
