import { describe, expect, it } from 'vitest';
import { looksLikePhone, splitDevices } from './recentDevices';

const DAY = 24 * 60 * 60 * 1000;
const now = 100 * DAY;
const device = (id: string, daysAgo?: number) => ({
  id,
  last_seen_ts: daysAgo === undefined ? undefined : now - daysAgo * DAY,
});
const ids = (list: { id: string }[]) => list.map((d) => d.id).join('');

describe('splitDevices', () => {
  it('sorts by last use and folds what was not used for a month', () => {
    const list = [device('c', 40), device('a', 1), device('d'), device('b', 29)];
    const { recent, older } = splitDevices(list, now);
    expect(ids(recent)).toBe('ab');
    expect(ids(older)).toBe('cd');
  });

  it('shows five at most, without losing any', () => {
    const { recent, older } = splitDevices(
      ['a', 'b', 'c', 'd', 'e', 'f', 'g'].map((id, i) => device(id, i)),
      now
    );
    expect(ids(recent)).toBe('abcde');
    expect(ids(older)).toBe('fg');
  });

  it('leaves the list it was given alone', () => {
    const list = [device('b', 2), device('a', 1)];
    splitDevices(list, now);
    expect(ids(list)).toBe('ba');
  });

  it('handles no devices', () => {
    expect(splitDevices([], now)).toEqual({ recent: [], older: [] });
  });
});

describe('looksLikePhone', () => {
  it('tells phones from computers by name', () => {
    expect(looksLikePhone('blazeroom on Android')).toBe(true);
    expect(looksLikePhone('Chrome on Windows')).toBe(false);
    expect(looksLikePhone(undefined)).toBe(false);
  });
});
