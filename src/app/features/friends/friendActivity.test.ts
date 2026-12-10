import { describe, expect, it } from 'vitest';
import { activityLabel, matchesQuery, seenLabel } from './friendActivity';

const NOW = Date.UTC(2026, 11, 9, 12);
const MIN = 60_000;

describe('seenLabel', () => {
  it('reads like a person would say it', () => {
    expect(seenLabel(undefined, NOW)).toBe('Offline');
    expect(seenLabel(0, NOW)).toBe('Offline');
    expect(seenLabel(NOW - 20_000, NOW)).toBe('Seen just now');
    expect(seenLabel(NOW - 12 * MIN, NOW)).toBe('Seen 12 min ago');
    expect(seenLabel(NOW - 125 * MIN, NOW)).toBe('Seen 2 h ago');
    expect(seenLabel(NOW - 30 * 60 * MIN, NOW)).toBe('Seen yesterday');
    expect(seenLabel(NOW - 3 * 24 * 60 * MIN, NOW)).toBe('Seen 3 days ago');
    expect(seenLabel(NOW - 45 * 24 * 60 * MIN, NOW)).toBe('Seen over a month ago');
  });

  it('treats a clock a little ahead as just now', () => {
    expect(seenLabel(NOW + 5000, NOW)).toBe('Seen just now');
  });
});

describe('activityLabel', () => {
  it('prefers a call, then a game, then presence', () => {
    expect(activityLabel('online', 'Sala 1', 'Truco')).toBe('In a call · Sala 1');
    expect(activityLabel('online', undefined, 'Truco')).toBe('Playing Truco');
    expect(activityLabel('unavailable', undefined, undefined)).toBe('Away');
    expect(activityLabel('online', undefined, undefined)).toBe('Online');
  });
});

describe('matchesQuery', () => {
  it('matches name or ID, ignoring case and accents', () => {
    expect(matchesQuery('', 'Ana')).toBe(true);
    expect(matchesQuery('JU', 'Júlia', '@julia:blazeroom.com.br')).toBe(true);
    expect(matchesQuery('julia', 'Júlia')).toBe(true);
    expect(matchesQuery('blazeroom', 'Ana', '@ana:blazeroom.com.br')).toBe(true);
    expect(matchesQuery('bruno', 'Ana', '@ana:blazeroom.com.br')).toBe(false);
  });
});
