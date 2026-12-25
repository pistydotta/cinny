import { globalStyle, style } from '@vanilla-extract/css';
import { color } from 'folds';
import { forgeColor } from '../../forge-theme/forgeColor.css';
import { forgeMotion, forgeSpace, forgeType } from '../../forge-theme/tokens';

export const Credit = style({
  display: 'flex',
  gap: forgeSpace.S200,
  justifyContent: 'space-between',
  alignItems: 'center',
});
globalStyle(`${Credit} > div`, { display: 'grid', minWidth: 0, overflowWrap: 'anywhere' });
globalStyle(`${Credit} > div > a`, { ...forgeType.bodySm, color: forgeColor.Text.Secondary });
globalStyle(`${Credit} > div > a:first-child`, {
  ...forgeType.body,
  fontWeight: 600,
  color: color.Surface.OnContainer,
});
globalStyle(`${Credit} > a`, { whiteSpace: 'nowrap', ...forgeType.bodySm, fontWeight: 600 });
globalStyle(`${Credit} a:hover`, { textDecoration: 'underline' });

// A common question: the whole line opens its answer; + and – say which way it goes.
export const Question = style({ width: '100%' });
globalStyle(`${Question} > summary`, {
  ...forgeType.body,
  fontWeight: 600,
  display: 'flex',
  justifyContent: 'space-between',
  gap: forgeSpace.S300,
  cursor: 'pointer',
  listStyle: 'none',
});
globalStyle(`${Question} > summary::-webkit-details-marker`, { display: 'none' });
globalStyle(`${Question} > summary::after`, {
  content: '"+"',
  ...forgeType.title,
  lineHeight: 1,
  color: forgeColor.Text.Secondary,
  fontWeight: 400,
  transition: `transform ${forgeMotion.fast} ${forgeMotion.easeOut}`,
});
globalStyle(`${Question}[open] > summary::after`, { content: '"–"' });
globalStyle(`${Question} > p`, {
  ...forgeType.bodySm,
  margin: `${forgeSpace.S200} 0 0`,
  color: forgeColor.Text.Secondary,
  maxWidth: '60ch',
});

// The foot: one line of small text and links.
export const Foot = style({
  display: 'flex',
  flexWrap: 'wrap',
  gap: `${forgeSpace.S100} ${forgeSpace.S300}`,
  ...forgeType.bodySm,
  color: forgeColor.Text.Secondary,
});
globalStyle(`${Foot} a`, { color: forgeColor.Ember.Main });
globalStyle(`${Foot} a:hover`, { textDecoration: 'underline' });

export const Licences = style({ display: 'flex', flexDirection: 'column', gap: forgeSpace.S200 });
globalStyle(`${Licences} > summary`, {
  ...forgeType.bodySm,
  color: forgeColor.Ember.Main,
  cursor: 'pointer',
  width: 'fit-content',
});
