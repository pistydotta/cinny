import { describe, expect, it } from 'vitest';
import { lastActiveFrom } from './lastSeen';

describe('lastActiveFrom', () => {
  it('counts back from when the server answered', () => {
    expect(lastActiveFrom(1_000_000, 300_000)).toBe(700_000);
    expect(lastActiveFrom(1_000_000, 0)).toBe(1_000_000);
  });

  it('is unknown when the server sent no time', () => {
    expect(lastActiveFrom(1_000_000, undefined)).toBeUndefined();
    expect(lastActiveFrom(1_000_000, -5)).toBeUndefined();
  });
});
