import { Chess, Move } from 'chess.js';

export type Color = 'white' | 'black';
export type Clock = { initial: number; increment: number };
export type Ply = { san: string; from: string; to: string; color: 'w' | 'b'; captured?: string };
export type Replay = { fens: string[]; plies: Ply[] };

export const START_FEN = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';

/** Every position of a game, from the start (`fens[0]`) to after its last move. */
export function replay(moves: string[]): Replay {
  const chess = new Chess();
  const fens = [chess.fen()];
  const plies: Ply[] = [];
  for (let i = 0; i < moves.length; i += 1) {
    let move: Move;
    try {
      move = chess.move(moves[i]);
    } catch {
      break;
    }
    plies.push({
      san: move.san,
      from: move.from,
      to: move.to,
      color: move.color,
      captured: move.captured,
    });
    fens.push(chess.fen());
  }
  return { fens, plies };
}

export const colorOfSeat = (seat: number): Color => (seat === 1 ? 'black' : 'white');
export const sideToMove = (fen: string): Color => (fen.split(' ')[1] === 'b' ? 'black' : 'white');

/** Legal destinations by square, as chessground wants them. */
export function destsOf(moves: { from: string; to: string }[]): Map<string, string[]> {
  const dests = new Map<string, string[]>();
  moves.forEach(({ from, to }) => dests.set(from, [...(dests.get(from) ?? []), to]));
  return dests;
}

export const legalMovesOf = (fen: string) =>
  new Chess(fen)
    .moves({ verbose: true })
    .map(({ from, to, promotion }) => ({ from, to, promotion }));

const VALUE: Record<string, number> = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 0 };
const ORDER = ['q', 'r', 'b', 'n', 'p'];

/**
 * The pieces each side has taken (by the taker's colour, most valuable first) and how far ahead
 * in material each side is (only one of the two is positive).
 */
export function material(fen: string) {
  const counts: Record<string, number> = {};
  fen
    .split(' ')[0]
    .split('')
    .forEach((ch) => {
      if (/[a-z]/i.test(ch)) counts[ch] = (counts[ch] ?? 0) + 1;
    });
  const start: Record<string, number> = { p: 8, n: 2, b: 2, r: 2, q: 1 };
  const taken = { white: [] as string[], black: [] as string[] };
  let score = 0;
  ORDER.forEach((type) => {
    const blackLost = Math.max(0, start[type] - (counts[type] ?? 0));
    const whiteLost = Math.max(0, start[type] - (counts[type.toUpperCase()] ?? 0));
    for (let i = 0; i < blackLost; i += 1) taken.white.push(type);
    for (let i = 0; i < whiteLost; i += 1) taken.black.push(type);
    // Promotions add material the start didn't have.
    score += ((counts[type.toUpperCase()] ?? 0) - (counts[type] ?? 0)) * VALUE[type];
  });
  return { taken, ahead: { white: Math.max(0, score), black: Math.max(0, -score) } };
}

/** 5:00, 0:42, and tenths under ten seconds: 0:09.4. */
export function formatClock(ms: number) {
  const left = Math.max(0, ms);
  if (left < 10_000) return `0:0${Math.floor(left / 1000)}.${Math.floor((left % 1000) / 100)}`;
  const total = Math.ceil(left / 1000);
  const hours = Math.floor(total / 3600);
  const minutes = Math.floor((total % 3600) / 60);
  const seconds = String(total % 60).padStart(2, '0');
  return hours
    ? `${hours}:${String(minutes).padStart(2, '0')}:${seconds}`
    : `${minutes}:${seconds}`;
}

export type Speed = 'bullet' | 'blitz' | 'rapid' | 'classical' | 'unlimited';
export type TimeControl = { minutes: number; increment: number };

// The ones offered when creating a game, as on the big chess sites.
export const TIME_CONTROLS: TimeControl[] = [
  { minutes: 1, increment: 0 },
  { minutes: 2, increment: 1 },
  { minutes: 3, increment: 0 },
  { minutes: 3, increment: 2 },
  { minutes: 5, increment: 0 },
  { minutes: 5, increment: 3 },
  { minutes: 10, increment: 0 },
  { minutes: 10, increment: 5 },
  { minutes: 15, increment: 10 },
  { minutes: 30, increment: 0 },
  { minutes: 30, increment: 20 },
];

/** Lichess's speed bands, by the expected length of a 40-move game. */
export function speedOf(clock?: Clock | TimeControl | null): Speed {
  if (!clock) return 'unlimited';
  const base = 'initial' in clock ? clock.initial / 1000 : clock.minutes * 60;
  const increment = 'initial' in clock ? clock.increment / 1000 : clock.increment;
  const total = base + 40 * increment;
  if (total < 180) return 'bullet';
  if (total < 480) return 'blitz';
  if (total < 1500) return 'rapid';
  return 'classical';
}

export function clockLabel(clock?: Clock | null) {
  if (!clock) return '∞';
  return `${clock.initial / 60_000}+${clock.increment / 1000}`;
}

/* ---------- The computer ---------- */

export type Level = {
  skill: number;
  depth: number;
  movetime: number;
  // How often it plays a random legal move instead, so the first levels can be beaten.
  blunder: number;
};

// Eight levels, from someone who just learned the moves to far beyond any of us.
export const LEVELS: Level[] = [
  { skill: 0, depth: 1, movetime: 50, blunder: 0.35 },
  { skill: 2, depth: 2, movetime: 100, blunder: 0.2 },
  { skill: 5, depth: 3, movetime: 150, blunder: 0.1 },
  { skill: 8, depth: 5, movetime: 250, blunder: 0.04 },
  { skill: 11, depth: 7, movetime: 350, blunder: 0 },
  { skill: 14, depth: 10, movetime: 500, blunder: 0 },
  { skill: 17, depth: 14, movetime: 800, blunder: 0 },
  { skill: 20, depth: 20, movetime: 1500, blunder: 0 },
];

/* ---------- Review ---------- */

// An evaluation from white's side: centipawns, or moves to mate (negative: black mates).
export type Evaluation = { cp?: number; mate?: number };

/** White's chance to win, -1 (black wins) to 1, from an evaluation (Lichess's curve). */
export function winChance(e: Evaluation) {
  if (e.mate !== undefined) return e.mate > 0 ? 1 : -1;
  const cp = Math.max(-1000, Math.min(1000, e.cp ?? 0));
  return 2 / (1 + Math.exp(-0.00368208 * cp)) - 1;
}

export type Judgement = 'inaccuracy' | 'mistake' | 'blunder';

/** How bad a move was, from the evaluations before and after it, for the side that made it. */
export function judge(before: Evaluation, after: Evaluation, color: 'w' | 'b'): Judgement | null {
  const sign = color === 'w' ? 1 : -1;
  // Lichess's thresholds, on the -1 to 1 scale.
  const loss = sign * (winChance(before) - winChance(after));
  if (loss >= 0.3) return 'blunder';
  if (loss >= 0.2) return 'mistake';
  if (loss >= 0.1) return 'inaccuracy';
  return null;
}

/** The bar's fill for white, 0 to 100. */
export const evalPercent = (e?: Evaluation) => (e ? 50 + 50 * winChance(e) : 50);

export function evalText(e?: Evaluation) {
  if (!e) return '';
  if (e.mate !== undefined) return `M${Math.abs(e.mate)}`;
  // A checkmate on the board (see useReview's MATED).
  if (Math.abs(e.cp ?? 0) >= 100_000) return '#';
  const pawns = (e.cp ?? 0) / 100;
  return `${pawns > 0 ? '+' : ''}${pawns.toFixed(1)}`;
}

/** A UCI move ("e7e8q") as SAN in the position `fen`, or undefined when it isn't legal there. */
export function uciToSan(fen: string, uci: string) {
  try {
    return new Chess(fen).move({ from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci[4] })
      .san;
  } catch {
    return undefined;
  }
}
