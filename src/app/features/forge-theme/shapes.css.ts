import { globalStyle } from '@vanilla-extract/css';
import * as sidebarCss from '../../components/sidebar/Sidebar.css';
import * as userAvatarCss from '../../components/user-avatar/UserAvatar.css';
import { forgeRadius } from './tokens';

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

// Spaces and the rail's tabs (Home, Friends, Games…) are places and controls: square. Upstream
// made them circles in dark mode only.
const railTab = sidebarCss.SidebarAvatar({ outlined: true }).split(' ').pop();
globalStyle(
  themes
    .flatMap((t) => [`${t} .${sidebarCss.SidebarSpaceAvatar}`, `${t} button.${railTab}`])
    .join(', '),
  { borderRadius: forgeRadius.control }
);
