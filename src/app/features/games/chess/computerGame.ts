import { Chess } from 'chess.js';
import { Color, LEVELS } from './chessLogic';

// A game against Stockfish is played in the browser only and kept on this device.
export type ComputerGame = {
  moves: string[];
  color: Color;
  // 1 to 8.
  level: number;
  resigned?: boolean;
};

const KEY = 'blazeroom.chess.computer';

export function parseGame(raw: string | null): ComputerGame | undefined {
  try {
    const g = JSON.parse(raw ?? 'null');
    if (
      !g ||
      !Array.isArray(g.moves) ||
      !g.moves.every((m: unknown) => typeof m === 'string') ||
      (g.color !== 'white' && g.color !== 'black') ||
      !Number.isInteger(g.level) ||
      g.level < 1 ||
      g.level > LEVELS.length
    )
      return undefined;
    const chess = new Chess();
    g.moves.forEach((m: string) => chess.move(m));
    return { moves: g.moves, color: g.color, level: g.level, resigned: g.resigned === true };
  } catch {
    return undefined;
  }
}

export const loadGame = () => {
  try {
    return parseGame(localStorage.getItem(KEY));
  } catch {
    return undefined;
  }
};

export const saveGame = (game: ComputerGame | undefined) => {
  try {
    if (game) localStorage.setItem(KEY, JSON.stringify(game));
    else localStorage.removeItem(KEY);
  } catch {
    // Private mode: the game lasts until the page closes.
  }
};

export type Outcome = {
  winner: Color | null;
  reason: 'checkmate' | 'resigned' | 'stalemate' | 'insufficient' | 'repetition' | 'fifty_moves';
};

export function outcomeOf(game: ComputerGame): Outcome | undefined {
  if (game.resigned)
    return { winner: game.color === 'white' ? 'black' : 'white', reason: 'resigned' };
  const chess = new Chess();
  game.moves.forEach((m) => chess.move(m));
  if (chess.isCheckmate())
    return { winner: chess.turn() === 'w' ? 'black' : 'white', reason: 'checkmate' };
  if (chess.isStalemate()) return { winner: null, reason: 'stalemate' };
  if (chess.isInsufficientMaterial()) return { winner: null, reason: 'insufficient' };
  if (chess.isThreefoldRepetition()) return { winner: null, reason: 'repetition' };
  if (chess.isDraw()) return { winner: null, reason: 'fifty_moves' };
  return undefined;
}

/** Takes my last move back, and the computer's reply if it made one. */
export function takeBack(game: ComputerGame): ComputerGame {
  const mine = game.color === 'white' ? 0 : 1;
  let { length } = game.moves;
  // The computer replied: drop its move first.
  if (length > 0 && (length - 1) % 2 !== mine) length -= 1;
  // Nothing of mine to take back (the computer opened as white): leave the game as it is.
  if (length === 0 || (length - 1) % 2 !== mine) return game;
  return { ...game, moves: game.moves.slice(0, length - 1) };
}

export const canTakeBack = (game: ComputerGame) =>
  !game.resigned && takeBack(game).moves.length < game.moves.length;
