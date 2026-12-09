import { describe, expect, it } from 'vitest';
import {
  clockLabel,
  destsOf,
  evalText,
  formatClock,
  judge,
  material,
  replay,
  speedOf,
  uciToSan,
  winChance,
} from './chessLogic';

describe('chess logic', () => {
  it('replays a game into positions and plies, stopping at a bad move', () => {
    const { fens, plies } = replay(['e4', 'd5', 'exd5', 'Qxd5', 'Zz9', 'Nc3']);
    expect(fens).toHaveLength(5);
    expect(plies.map((p) => p.san)).toEqual(['e4', 'd5', 'exd5', 'Qxd5']);
    expect(plies[2]).toMatchObject({ from: 'e4', to: 'd5', color: 'w', captured: 'p' });
  });

  it('groups destinations by square', () => {
    expect(
      destsOf([
        { from: 'e2', to: 'e3' },
        { from: 'e2', to: 'e4' },
        { from: 'g1', to: 'f3' },
      ])
    ).toEqual(
      new Map([
        ['e2', ['e3', 'e4']],
        ['g1', ['f3']],
      ])
    );
  });

  it('counts taken pieces and the material lead', () => {
    const { fens } = replay(['e4', 'd5', 'exd5', 'Qxd5', 'Nc3', 'Qxa2', 'Rxa2']);
    const m = material(fens[fens.length - 1]);
    expect(m.taken.white).toEqual(['q', 'p']);
    expect(m.taken.black).toEqual(['p', 'p']);
    expect(m.ahead).toEqual({ white: 8, black: 0 });
  });

  it('formats clocks', () => {
    expect(formatClock(300_000)).toBe('5:00');
    expect(formatClock(61_001)).toBe('1:02');
    expect(formatClock(9_450)).toBe('0:09.4');
    expect(formatClock(-5)).toBe('0:00.0');
    expect(formatClock(3_725_000)).toBe('1:02:05');
  });

  it('names speeds and labels clocks', () => {
    expect(speedOf({ minutes: 1, increment: 0 })).toBe('bullet');
    expect(speedOf({ minutes: 3, increment: 2 })).toBe('blitz');
    expect(speedOf({ initial: 600_000, increment: 5000 })).toBe('rapid');
    expect(speedOf({ minutes: 30, increment: 20 })).toBe('classical');
    expect(speedOf(null)).toBe('unlimited');
    expect(clockLabel({ initial: 180_000, increment: 2000 })).toBe('3+2');
    expect(clockLabel(null)).toBe('∞');
  });

  it('judges moves by the winning chance they give away', () => {
    expect(winChance({ cp: 0 })).toBe(0);
    expect(winChance({ mate: -3 })).toBe(-1);
    expect(judge({ cp: 30 }, { cp: 10 }, 'w')).toBeNull();
    expect(judge({ cp: 50 }, { cp: -400 }, 'w')).toBe('blunder');
    expect(judge({ cp: 0 }, { cp: 150 }, 'b')).toBe('mistake');
    expect(judge({ cp: 0 }, { cp: 150 }, 'w')).toBeNull();
    expect(evalText({ cp: 134 })).toBe('+1.3');
    expect(evalText({ mate: -2 })).toBe('M2');
  });

  it('reads engine moves as SAN', () => {
    expect(uciToSan(replay([]).fens[0], 'g1f3')).toBe('Nf3');
    expect(uciToSan(replay([]).fens[0], 'e2e5')).toBeUndefined();
  });
});
