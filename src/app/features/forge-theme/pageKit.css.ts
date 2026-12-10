import { globalStyle, style } from '@vanilla-extract/css';
import { color, config, toRem } from 'folds';
import { forgeColor } from './forgeColor.css';
import { forgeMotion, forgeRadius, forgeSpace, forgeType } from './tokens';

// The pieces every page is built from (docs/design-direction.md): the big title with its
// toolbar, the empty state, the bordered list panel and the dropdown for a choice.

const hairline = `1px solid ${color.Surface.ContainerLine}`;

// ---- Page header: a big title, and under it the tabs and the main action over a hairline.

export const Header = style({
  display: 'flex',
  flexDirection: 'column',
  gap: forgeSpace.S300,
  paddingTop: forgeSpace.S200,
});

export const TitleRow = style({
  display: 'flex',
  alignItems: 'center',
  gap: forgeSpace.S200,
  minWidth: 0,
});

export const Title = style({
  ...forgeType.display,
  margin: 0,
  letterSpacing: '-0.01em',
  minWidth: 0,
  overflow: 'hidden',
  textOverflow: 'ellipsis',
  whiteSpace: 'nowrap',
});

export const Toolbar = style({
  display: 'flex',
  alignItems: 'flex-end',
  flexWrap: 'wrap',
  columnGap: forgeSpace.S400,
  rowGap: forgeSpace.S200,
  borderBottom: hairline,
  minHeight: toRem(40),
});

// A page with nothing to put in the toolbar keeps the hairline under its title.
export const ToolbarBare = style({ minHeight: 0 });

// It takes the rest of the line, so a search field can grow into it on a phone.
export const ToolbarEnd = style({
  marginLeft: 'auto',
  flexGrow: 1,
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'flex-end',
  gap: forgeSpace.S200,
  paddingBottom: forgeSpace.S200,
  minWidth: 0,
});

export const Tabs = style({
  display: 'flex',
  alignItems: 'flex-end',
  gap: forgeSpace.S400,
  minWidth: 0,
  overflowX: 'auto',
  scrollbarWidth: 'none',
});

// Text tabs with an ember underline, like the settings tabs.
export const Tab = style({
  display: 'inline-flex',
  alignItems: 'center',
  gap: forgeSpace.S100,
  flexShrink: 0,
  height: toRem(36),
  padding: 0,
  border: 0,
  borderBottom: '2px solid transparent',
  marginBottom: '-1px',
  background: 'none',
  color: forgeColor.Text.Secondary,
  font: 'inherit',
  ...forgeType.body,
  fontWeight: 600,
  cursor: 'pointer',
  transition: `color ${forgeMotion.fast} ${forgeMotion.easeOut}`,
  selectors: {
    '&:hover': { color: color.Surface.OnContainer },
    '&[aria-selected=true]': {
      color: color.Surface.OnContainer,
      borderBottomColor: forgeColor.Ember.Main,
    },
  },
});

// A count beside a tab's name: a quiet pill.
export const TabCount = style({
  ...forgeType.caption,
  minWidth: toRem(18),
  padding: `0 ${forgeSpace.S100}`,
  borderRadius: forgeRadius.pill,
  backgroundColor: color.SurfaceVariant.Container,
  border: `1px solid ${color.SurfaceVariant.ContainerLine}`,
  color: color.SurfaceVariant.OnContainer,
  textAlign: 'center',
});

// ---- A page with no tabs (SimplePage): one column as wide as Visão geral's.

export const SimpleColumn = style({
  display: 'flex',
  flexDirection: 'column',
  gap: forgeSpace.S500,
  maxWidth: toRem(640),
  margin: '0 auto',
  paddingBottom: forgeSpace.S700,
});

export const Lede = style({
  ...forgeType.body,
  margin: 0,
  color: forgeColor.Text.Secondary,
});

// ---- Empty state: an outline icon, a title, one line and the action, centred, no box.

export const Empty = style({
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'center',
  textAlign: 'center',
  gap: forgeSpace.S200,
  padding: `${forgeSpace.S800} ${forgeSpace.S400}`,
});

export const EmptyIcon = style({
  color: forgeColor.Text.Faint,
  marginBottom: forgeSpace.S100,
});

export const EmptyTitle = style({ ...forgeType.heading, margin: 0 });

export const EmptyLine = style({
  ...forgeType.body,
  margin: 0,
  maxWidth: toRem(380),
  color: forgeColor.Text.Secondary,
});

export const EmptyAction = style({ marginTop: forgeSpace.S200 });

// ---- List panel: one bordered panel, rows split by hairlines.

export const Panel = style({
  display: 'flex',
  flexDirection: 'column',
  border: `1px solid ${color.SurfaceVariant.ContainerLine}`,
  borderRadius: forgeRadius.card,
  backgroundColor: color.SurfaceVariant.Container,
  color: color.SurfaceVariant.OnContainer,
  overflow: 'hidden',
});

export const Row = style({
  display: 'flex',
  alignItems: 'center',
  gap: forgeSpace.S300,
  minHeight: toRem(40),
  padding: `${forgeSpace.S100} ${forgeSpace.S300}`,
  minWidth: 0,
});

// A hairline between rows; a panel's other content (a form, a title) gets none.
globalStyle(`${Row} + ${Row}`, { borderTop: `1px solid ${color.SurfaceVariant.ContainerLine}` });

// A row that is a link or a button: it lights up under the pointer.
export const RowAction = style({
  cursor: 'pointer',
  selectors: { '&:hover': { backgroundColor: color.SurfaceVariant.ContainerHover } },
});

export const Section = style({
  display: 'flex',
  flexDirection: 'column',
  gap: forgeSpace.S200,
});

export const SectionLabel = style({
  ...forgeType.overline,
  margin: 0,
  textTransform: 'uppercase',
  color: forgeColor.Text.Faint,
});

// ---- Select: a choice from a list, as a dropdown.

export const SelectWrap = style({
  position: 'relative',
  display: 'inline-flex',
  alignItems: 'center',
  minWidth: 0,
});

export const Select = style({
  appearance: 'none',
  height: toRem(32),
  minWidth: 0,
  maxWidth: '100%',
  padding: `0 ${toRem(28)} 0 ${config.space.S300}`,
  border: `1px solid ${color.SurfaceVariant.ContainerLine}`,
  borderRadius: forgeRadius.control,
  backgroundColor: color.SurfaceVariant.Container,
  color: color.SurfaceVariant.OnContainer,
  font: 'inherit',
  ...forgeType.bodySm,
  fontWeight: 600,
  cursor: 'pointer',
  selectors: {
    '&:hover': { backgroundColor: color.SurfaceVariant.ContainerHover },
    '&:disabled': { opacity: config.opacity.Disabled, cursor: 'not-allowed' },
  },
});
// The open list is drawn by the browser: dark mode asks it for dark colours.
globalStyle(`body.dark-theme ${Select}`, { colorScheme: 'dark' });

export const SelectChevron = style({
  position: 'absolute',
  right: config.space.S200,
  pointerEvents: 'none',
  color: forgeColor.Text.Secondary,
});

export const Field = style({
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'space-between',
  gap: forgeSpace.S200,
  minWidth: 0,
});

export const FieldLabel = style({
  ...forgeType.caption,
  fontWeight: 600,
  color: forgeColor.Text.Secondary,
});
