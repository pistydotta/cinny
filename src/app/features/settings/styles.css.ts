import { style } from '@vanilla-extract/css';
import { config } from 'folds';
import { forgeColor } from '../forge-theme/forgeColor.css';
import { forgeSpace, forgeType } from '../forge-theme/tokens';

export const SequenceCardStyle = style({
  padding: config.space.S300,
});

// A group's heading over its panel of rows: its name, and a line on what the group is for.
export const SectionHeading = style({
  display: 'flex',
  flexDirection: 'column',
  gap: forgeSpace.S100,
});
export const SectionName = style({
  ...forgeType.title,
});
export const SectionDescription = style({
  ...forgeType.body,
  color: forgeColor.Text.Secondary,
});
