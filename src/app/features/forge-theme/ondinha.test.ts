import { describe, expect, it } from 'vitest';
import { CREST_HEIGHT, CYCLE_MS, LANDING, WAVE_CLIP, crestAt } from './ondinha';

describe('the Ondinha', () => {
  it('uses the 0.75x clock and starts the ripple when the spark lands', () => {
    expect(CYCLE_MS).toBeCloseTo(4266.67, 1);
    expect((CYCLE_MS * LANDING) / 100).toBeCloseTo(2986.67, 1);
    expect(crestAt(LANDING - 1).opacity).toBe(0);
    expect(crestAt(LANDING)).toMatchObject({ distance: 0, height: 0, opacity: 0 });
    expect(crestAt(LANDING + 1).opacity).toBe(1);
  });

  it('stays below the music card and within the horizontal clip', () => {
    let previous = 0;
    for (let p = LANDING; p <= 100; p += 0.25) {
      const { distance, width, height } = crestAt(p);
      expect(distance).toBeGreaterThanOrEqual(previous);
      expect(distance + 24 * width).toBeLessThan(WAVE_CLIP);
      expect(height * CREST_HEIGHT).toBeLessThanOrEqual(8);
      previous = distance;
    }
  });

  it('spreads out and subsides before the next spark', () => {
    const peak = crestAt(73);
    const late = crestAt(96);
    expect(peak.height).toBeGreaterThan(0.95);
    expect(peak.opacity).toBe(1);
    expect(crestAt(86).opacity).toBeLessThan(peak.opacity);
    expect(crestAt(86).opacity).toBeGreaterThan(late.opacity);
    expect(crestAt(90).distance).toBeGreaterThan(110);
    expect(late.width).toBeGreaterThan(peak.width);
    expect(late.height).toBeLessThan(peak.height);
    expect(late.opacity).toBeLessThan(peak.opacity);
    expect(crestAt(100).opacity).toBe(0);
  });
});
