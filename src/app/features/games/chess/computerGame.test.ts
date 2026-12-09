import { describe, expect, it } from 'vitest';
import { canTakeBack, outcomeOf, parseGame, takeBack } from './computerGame';

describe('computer games', () => {
  it('reads only valid saved games', () => {
    expect(parseGame(null)).toBeUndefined();
    expect(parseGame('{"moves":["e4"],"color":"white","level":9}')).toBeUndefined();
    expect(parseGame('{"moves":["e5"],"color":"white","level":3}')).toBeUndefined();
    expect(parseGame('{"moves":["e4","e5"],"color":"black","level":3}')).toEqual({
      moves: ['e4', 'e5'],
      color: 'black',
      level: 3,
      resigned: false,
    });
  });

  it('takes back my move and the reply to it', () => {
    const game = { moves: ['e4', 'e5', 'Nf3', 'Nc6'], color: 'white' as const, level: 1 };
    expect(takeBack(game).moves).toEqual(['e4', 'e5']);
    expect(takeBack({ ...game, moves: ['e4', 'e5', 'Nf3'] }).moves).toEqual(['e4', 'e5']);
    expect(takeBack({ ...game, color: 'black' }).moves).toEqual(['e4', 'e5', 'Nf3']);
    expect(canTakeBack({ ...game, color: 'black', moves: ['e4'] })).toBe(false);
    expect(canTakeBack({ ...game, moves: [] })).toBe(false);
  });

  it('knows how a game ended', () => {
    const mate = { moves: ['f3', 'e5', 'g4', 'Qh4#'], color: 'white' as const, level: 1 };
    expect(outcomeOf(mate)).toEqual({ winner: 'black', reason: 'checkmate' });
    expect(outcomeOf({ ...mate, moves: ['e4'], resigned: true })).toEqual({
      winner: 'black',
      reason: 'resigned',
    });
    expect(outcomeOf({ ...mate, moves: ['e4'] })).toBeUndefined();
  });
});
