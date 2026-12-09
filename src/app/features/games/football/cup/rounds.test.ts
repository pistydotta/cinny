import { describe, expect, it } from 'vitest';
import { Cup, CupMatch } from './api';
import { locked, matchState, roundName } from './rounds';

const match = (id: string, a: number | null, b: number | null, scored = false): CupMatch => ({
  id,
  a,
  b,
  score: scored ? [1, 0] : null,
  pens: null,
  winner: scored ? a : null,
  loser: scored ? b : null,
});

describe('cup rounds', () => {
  it('names rounds from the final back', () => {
    expect([0, 1, 2, 3, 4].map((r) => roundName(r, 5))).toEqual([
      'Round of 32',
      'Round of 16',
      'Quarter-finals',
      'Semi-finals',
      'Final',
    ]);
  });

  it('tells byes, waiting, ready and played matches apart', () => {
    expect(matchState(match('0-0', 0, -1))).toBe('bye');
    expect(matchState(match('1-0', 0, null))).toBe('waiting');
    expect(matchState(match('0-1', 1, 2))).toBe('ready');
    expect(matchState(match('0-1', 1, 2, true))).toBe('played');
  });

  it('locks a result once the match it decides has one', () => {
    const cup = {
      bracket: {
        rounds: [[match('0-0', 0, 3, true), match('0-1', 1, 2, true)], [match('1-0', 0, 1)]],
        third: match('third', 3, 2, true),
        champion: null,
        runnerUp: null,
        thirdPlace: null,
      },
    } as unknown as Cup;
    expect(locked(cup, '0-0')).toBe(true);
    cup.bracket.third = match('third', 3, 2);
    expect(locked(cup, '0-1')).toBe(false);
    cup.bracket.rounds[1][0] = match('1-0', 0, 1, true);
    expect(locked(cup, '0-1')).toBe(true);
    expect(locked(cup, '1-0')).toBe(false);
  });
});
