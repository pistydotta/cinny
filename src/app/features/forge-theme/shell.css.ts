import { assignVars, globalStyle, keyframes } from '@vanilla-extract/css';
import { color, config, toRem } from 'folds';
import * as navCss from '../../components/nav/styles.css';
import * as sidebarCss from '../../components/sidebar/Sidebar.css';
import * as pageCss from '../../components/page/style.css';
import { forgeDark } from './palette';
import { forgeColor } from './forgeColor.css';
import { foldsClasses } from './foldsClasses';
import {
  forgeFont,
  forgeInset,
  forgeRadius,
  forgeShadowDark,
  forgeShadowLight,
  forgeTint,
} from './tokens';
import './switch.css';
import './shapes.css';

// Forge restyles Cinny's shell from here, so the upstream style files stay untouched.
const { mono } = forgeFont;

// Elevation per mode. The theme-class prefix outranks folds' config class on the same <body>.
globalStyle('body.light-theme', { vars: assignVars(config.shadow, forgeShadowLight) });
globalStyle('body.dark-theme', { vars: assignVars(config.shadow, forgeShadowDark) });

// One keyboard focus ring for everything focusable: the ember outline folds' own controls
// already draw. :where keeps it at zero specificity, so a component's own focus style wins, and
// the games' plain buttons, which had only the browser's ring (lost on their dark tables), get
// it too.
globalStyle(
  ':where(button, a, input, select, textarea, summary, [role=button], [role=tab], [role=menuitem], [tabindex]):focus-visible',
  { outline: `2px solid ${forgeColor.Ember.Main}`, outlineOffset: '2px' }
);

// Cinny marks its main actions (Save, Join, Accept, Upgrade…) with folds' green Success button.
// In Forge green is a status colour, never a button: those buttons take the wine Primary, in every
// fill, and so does a spinner inside them. Success badges, chips and presence dots stay green.
// Without a fill (Cinny's "Reset" beside "Save") the wine is too dark to read as text on the dark
// panel, so that one is ember, like a link.
const successButtons = [foldsClasses.Button, foldsClasses.IconButton];
globalStyle(successButtons.map(({ base, Success }) => `.${base}.${Success}`).join(', '), {
  vars: assignVars(color.Success, color.Primary),
});
globalStyle(
  successButtons.map(({ base, Success, None }) => `.${base}.${Success}.${None}`).join(', '),
  { vars: { [color.Success.Main]: forgeColor.Ember.Main } }
);

// Three buttons (docs/design-direction.md, Buttons). The main action is solid wine: folds' Soft
// wine read as switched off on dark, so a Soft Primary (or Success, repainted above) button is
// drawn Solid. A secondary action is the bordered grey: Secondary in Soft or Solid fill, whose
// Solid was white on dark and black on light. A dangerous one is red text in a red border.
// Disabled stays folds' fade of the same button. A Spinner inside reads the same variables.
const button = foldsClasses.Button;
const wine = color.Primary;
globalStyle(`.${button.base}:is(.${button.Primary}, .${button.Success}).${button.Soft}`, {
  vars: {
    [wine.Container]: wine.Main,
    [wine.ContainerHover]: wine.MainHover,
    [wine.ContainerActive]: wine.MainActive,
    [wine.ContainerLine]: wine.MainLine,
    [wine.OnContainer]: wine.OnMain,
  },
});

const grey = color.SurfaceVariant;
const secondary = color.Secondary;
globalStyle(`.${button.base}.${button.Secondary}.${button.Soft}`, {
  vars: {
    [secondary.Container]: grey.Container,
    [secondary.ContainerHover]: grey.ContainerHover,
    [secondary.ContainerActive]: grey.ContainerActive,
    [secondary.ContainerLine]: grey.ContainerLine,
    [secondary.OnContainer]: grey.OnContainer,
  },
});
globalStyle(`.${button.base}.${button.Secondary}.${button.Solid}`, {
  vars: {
    [secondary.Main]: grey.Container,
    [secondary.MainHover]: grey.ContainerHover,
    [secondary.MainActive]: grey.ContainerActive,
    [secondary.MainLine]: grey.ContainerLine,
    [secondary.OnMain]: grey.OnContainer,
  },
});

// Solid paints its background from Critical.Main, which the text needs too, so the danger
// button sets its background itself rather than through the variables.
const danger = color.Critical;
const dangerButton = `.${button.base}.${button.Critical}:is(.${button.Solid}, .${button.Soft})`;
globalStyle(dangerButton, {
  vars: {
    [danger.OnMain]: danger.Main,
    [danger.OnContainer]: danger.Main,
    [danger.MainLine]: forgeTint(danger.Main, 45),
    [danger.ContainerLine]: forgeTint(danger.Main, 45),
  },
  backgroundColor: 'transparent',
});
globalStyle(`${dangerButton}:hover, ${dangerButton}:focus-visible`, {
  backgroundColor: forgeTint(danger.Main, 12),
});
globalStyle(`${dangerButton}:active, ${dangerButton}[aria-pressed=true]`, {
  backgroundColor: forgeTint(danger.Main, 20),
});

// Both bordered buttons get the 1px hairline the main action doesn't need.
globalStyle(
  [`.${button.base}.${button.Secondary}:is(.${button.Solid}, .${button.Soft})`, dangerButton].join(
    ', '
  ),
  { borderWidth: config.borderWidth.B300 }
);

// One text field. Cinny's inputs and text areas came in four neutral variants; light mode's
// Secondary was a heavy grey slab that read as disabled. Now each is the raised surface with a
// hairline, and an ember ring while typing. Critical and Warning fields keep their colours.
const fields = [foldsClasses.Input, foldsClasses.TextArea].map(
  ({ base, Background, Surface, SurfaceVariant, Secondary }) =>
    `.${base}:is(.${Background}, .${Surface}, .${SurfaceVariant}, .${Secondary})`
);
globalStyle(fields.join(', '), {
  backgroundColor: color.SurfaceVariant.Container,
  color: color.SurfaceVariant.OnContainer,
  boxShadow: forgeInset(color.SurfaceVariant.ContainerLine),
});
globalStyle(fields.flatMap((field) => [`${field}:focus`, `${field}:has(:focus)`]).join(', '), {
  boxShadow: forgeInset(forgeColor.Ember.Main, 2),
});

// One chip. Cinny's chips came in two heights and every radius; now every chip is 28px tall and
// square-shouldered. Background and Surface chips stay flush with the panel they sit on (the
// sidebar's category headers are chips); a Secondary one, light mode's heavy grey slab, is the
// raised surface; a Primary one (a choice, a filter) is ember. Status chips keep their colours.
// Pills are only ours (call-indicator/LivePill, counts).
const chip = foldsClasses.Chip;
globalStyle(`.${chip.base}`, { height: toRem(28), borderRadius: forgeRadius.control });
(['Secondary'] as const).forEach((variant) =>
  globalStyle(`.${chip.base}.${chip[variant]}`, {
    vars: {
      [color[variant].Container]: color.SurfaceVariant.Container,
      [color[variant].ContainerHover]: color.SurfaceVariant.ContainerHover,
      [color[variant].ContainerActive]: color.SurfaceVariant.ContainerActive,
      [color[variant].ContainerLine]: color.SurfaceVariant.ContainerLine,
      [color[variant].OnContainer]: color.SurfaceVariant.OnContainer,
    },
  })
);
globalStyle(`.${chip.base}.${chip.Primary}`, {
  vars: {
    [color.Primary.Container]: forgeTint(forgeColor.Ember.Main, 14),
    [color.Primary.ContainerHover]: forgeTint(forgeColor.Ember.Main, 20),
    [color.Primary.ContainerActive]: forgeTint(forgeColor.Ember.Main, 26),
    [color.Primary.ContainerLine]: forgeTint(forgeColor.Ember.Main, 45),
    [color.Primary.OnContainer]: color.Surface.OnContainer,
  },
});

// Cinny's modals and dialogs: the card radius and the dialog shadow, like ForgeDialog.
globalStyle(`.${foldsClasses.Modal.base}, .${foldsClasses.Dialog.base}`, {
  borderRadius: forgeRadius.card,
  boxShadow: config.shadow.E300,
});

// The open room or page: a raised row with an ember bar on its left edge.
globalStyle(`[aria-selected=true]:has(.${navCss.NavLink})`, {
  backgroundColor: color.Background.ContainerActive,
  boxShadow: `inset 2px 0 0 ${forgeColor.Ember.Main}`,
});

globalStyle(`.${navCss.NavCategoryHeader} p`, {
  fontFamily: mono,
  fontSize: '11px',
  letterSpacing: '0.08em',
  opacity: 0.6,
});

globalStyle('.light-theme time, .dark-theme time', {
  fontFamily: mono,
});

// Light mode paints the room list and the page in one tone; the icon rail alone is graphite. Its
// colour variables are re-pointed at the dark palette, one step up from black so the rail is not
// a hole beside the light page, and the buttons inside stay readable.
const rail = {
  ...forgeDark,
  Background: forgeDark.SurfaceVariant,
  SurfaceVariant: {
    Container: '#272B30',
    ContainerHover: '#31363C',
    ContainerActive: '#3B4047',
    ContainerLine: '#444A52',
    OnContainer: '#ECEEF0',
  },
};

globalStyle(`.light-theme .${sidebarCss.Sidebar}`, {
  vars: assignVars(color, rail),
});

// The room-list and room headers carried a bottom hairline that read as an extra horizontal rule
// across the top; drop it in both themes. The theme-class prefix wins over the recipe's own class.
const navHeaderClass = pageCss.PageNavHeader({ outlined: true }).split(' ').pop();
const pageHeaderClass = pageCss.PageHeader({ outlined: true }).split(' ').pop();
globalStyle(
  ['.dark-theme', '.light-theme']
    .flatMap((t) => [`${t} .${navHeaderClass}`, `${t} .${pageHeaderClass}`])
    .join(', '),
  { borderBottomWidth: 0 }
);

// The divider between the room list and the page is a wine thread that glows, with a bright spark
// gliding down it. The recipe returns "base variant"; the size-specific class is the one unique to
// the room list, and in Page.tsx the element right after it is the vertical divider (a folds
// <Line>). It must stay in flow: as an absolutely positioned flex item it would collapse to the
// top-left corner, so we only make it a positioning context for the two pseudo-elements. Both
// themes get the effect with their own palette; `.forge-static-divider` on <body> (a settings
// toggle) freezes it, same as prefers-reduced-motion.
const navClass = (size: '300' | '400') => pageCss.PageNav({ size }).split(' ').pop();
const dividerSel = (themeClass: string, suffix = '') =>
  (['400', '300'] as const)
    .map((size) => `${themeClass} .${navClass(size)} + *${suffix}`)
    .join(', ');
const staticSel = (themeClass: string, suffix: string) =>
  (['400', '300'] as const)
    .map((size) => `.forge-static-divider${themeClass} .${navClass(size)} + *${suffix}`)
    .join(', ');

// A full-height glow that breathes, so the thread reads even while the spark is elsewhere.
const emberPulse = keyframes({
  '0%, 100%': { opacity: 0.45 },
  '50%': { opacity: 0.85 },
});
// The streak glides down the divider until its tip meets the bottom edge (the call bar's top line,
// or the window's bottom), then is pressed into that line. The streak's box is the divider's full
// height, so translateY percentages are the divider's length and the timing holds at any height;
// the light itself is a --spark-h tall gradient at the top of that box.
const SPARK_CYCLE = '3.2s';
const sparkGlide = keyframes({
  '0%': { transform: 'translateY(calc(var(--spark-h) * -1))', opacity: 0 },
  '6%': { opacity: 1 },
  '60%': {
    transform: 'translateY(calc(100% - var(--spark-h))) scaleY(1)',
    animationTimingFunction: 'cubic-bezier(0.5, 0, 0.9, 0.5)',
  },
  '72%': { transform: 'translateY(calc(100% - var(--spark-h))) scaleY(0.02)', opacity: 1 },
  '74%, 100%': { transform: 'translateY(calc(100% - var(--spark-h))) scaleY(0)', opacity: 0 },
});

type DividerColors = {
  thread: string;
  glow: string;
  spark: string;
  halo: string;
  sparkHeight?: string;
};

const applyDivider = (themeClass: string, c: DividerColors) => {
  globalStyle(dividerSel(themeClass), {
    position: 'relative',
    borderColor: c.thread,
    pointerEvents: 'none',
    // Keep the streak and its blur inside the divider's own length, so nothing crosses the line
    // under it (the call bar's top border).
    clipPath: 'inset(0 -6px)',
  });
  // The thread's glow, a thin line riding the full height of the divider.
  globalStyle(dividerSel(themeClass, '::before'), {
    content: '""',
    position: 'absolute',
    left: '0',
    top: 0,
    bottom: 0,
    width: '1px',
    background: c.glow,
    willChange: 'opacity',
    animation: `${emberPulse} 3.4s ease-in-out infinite`,
    pointerEvents: 'none',
  });
  // The travelling streak: a crisp 1px core right on the thread, with a faint 3px halo painted as
  // a second layer (a blur filter smeared it). It scales toward the light's bottom edge, so the
  // squash at the end presses it into the line.
  globalStyle(dividerSel(themeClass, '::after'), {
    vars: { '--spark-h': c.sparkHeight ?? '340px' },
    content: '""',
    position: 'absolute',
    left: '-1px',
    top: 0,
    bottom: 0,
    width: '3px',
    background: [
      `${c.spark} center top / 1px var(--spark-h) no-repeat`,
      `linear-gradient(to bottom, transparent 20%, color-mix(in srgb, ${c.halo} 28%, transparent) 50%, transparent 80%) center top / 100% var(--spark-h) no-repeat`,
    ].join(', '),
    transformOrigin: '50% var(--spark-h)',
    willChange: 'transform, opacity',
    animation: `${sparkGlide} ${SPARK_CYCLE} linear infinite`,
    pointerEvents: 'none',
  });
  // Reduced motion or the static-divider setting: no animation, just the static wine thread.
  globalStyle(dividerSel(themeClass, '::before'), {
    '@media': { '(prefers-reduced-motion: reduce)': { animation: 'none', opacity: 0.75 } },
  });
  globalStyle(dividerSel(themeClass, '::after'), {
    '@media': { '(prefers-reduced-motion: reduce)': { animation: 'none', opacity: 0 } },
  });
  globalStyle(staticSel(themeClass, '::before'), { animation: 'none', opacity: 0.75 });
  globalStyle(staticSel(themeClass, '::after'), { animation: 'none', opacity: 0 });
};

// Dark mode: a bright ember over near black, in the wine accent. The core is ember lifted a touch.
const sparkCore = `color-mix(in srgb, ${forgeColor.Ember.Main} 85%, white)`;
applyDivider('.dark-theme', {
  thread: `color-mix(in srgb, ${color.Primary.Main} 55%, transparent)`,
  glow: `linear-gradient(to bottom, transparent, ${color.Primary.Main} 18%, ${color.Primary.MainActive} 50%, ${color.Primary.Main} 82%, transparent)`,
  spark: `linear-gradient(to bottom, transparent, ${color.Primary.MainActive} 26%, ${forgeColor.Ember.Main} 44%, ${sparkCore} 50%, ${forgeColor.Ember.Main} 56%, ${color.Primary.MainActive} 74%, transparent)`,
  halo: sparkCore,
});
// Light mode: red clashes on the near-white page, so the divider is neutral grey. The line itself
// stays light and thin; a darker, shorter grey streak travels over it, the reverse of dark mode.
applyDivider('.light-theme', {
  thread: 'color-mix(in srgb, #9BA1A9 50%, transparent)',
  glow: 'linear-gradient(to bottom, transparent, #C4C9CF 18%, #A6ACB4 50%, #C4C9CF 82%, transparent)',
  spark:
    'linear-gradient(to bottom, transparent, #AEB6C0 28%, #8A93A0 50%, #AEB6C0 72%, transparent)',
  halo: '#8A93A0',
  sparkHeight: '200px',
});

// Dark mode sets the icon rail apart by going one step below the frame, to near black.
globalStyle(`.dark-theme .${sidebarCss.Sidebar}`, {
  vars: assignVars(color, {
    ...forgeDark,
    Background: { ...forgeDark.Background, Container: '#050506', ContainerLine: '#050506' },
    SurfaceVariant: {
      Container: '#16181B',
      ContainerHover: '#202327',
      ContainerActive: '#2A2E33',
      ContainerLine: '#33383E',
      OnContainer: '#ECEEF0',
    },
  }),
});
