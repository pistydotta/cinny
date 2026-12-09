import { HALF_LENGTH, BOX_HALF_WIDTH, PENALTY_SPOT, SHOOTOUT_ROUNDS } from './data';
import { MatchState, Shootout, Side } from './types';

// The rules of a penalty shootout that need nothing of the match's stepping: who has won, who
// shoots next, the takers' order and where everyone waits. match.ts runs the kicks.

// The side that has won, or undefined while it goes on: in the first five rounds as soon as
// the other side can't catch up, after them at the end of a round with one side ahead.
export const shootoutWinner = (kicks: [boolean[], boolean[]]): Side | undefined => {
  const [a, b] = kicks;
  const ga = a.filter(Boolean).length;
  const gb = b.filter(Boolean).length;
  if (a.length <= SHOOTOUT_ROUNDS && b.length <= SHOOTOUT_ROUNDS) {
    if (ga + SHOOTOUT_ROUNDS - a.length < gb) return 1;
    if (gb + SHOOTOUT_ROUNDS - b.length < ga) return 0;
    return undefined;
  }
  if (a.length === b.length && ga !== gb) return ga > gb ? 0 : 1;
  return undefined;
};

// The side that shoots next: the one with fewer kicks, the first side on a level.
export const nextTurn = (so: Shootout): Side => {
  const [a, b] = so.kicks;
  if (a.length === b.length) return so.first;
  return a.length < b.length ? 0 : 1;
};

// A side's takers: the players on the pitch at full time, the best first and the keeper last.
export const takerOrder = (m: MatchState, side: Side): number[] =>
  m.players
    .map((p, i) => ({ p, i }))
    .filter(({ p }) => p.side === side && !p.off)
    .sort((x, y) => {
      const gk = Number(x.p.role === 'gk') - Number(y.p.role === 'gk');
      return gk || y.p.skill - x.p.skill || x.i - y.i;
    })
    .map(({ i }) => i);

// Who takes `side`'s next kick: round the order again after everyone has taken one, past
// anyone no longer on the pitch.
export const nextTaker = (m: MatchState, so: Shootout, side: Side): number => {
  const order = so.order[side].filter((i) => !m.players[i].off);
  if (!order.length) return so.order[side][0];
  return order[so.kicks[side].length % order.length];
};

export const shootoutSpot = (so: Shootout): number => so.end * (HALF_LENGTH - PENALTY_SPOT);

// Where a player waits while the kicks are taken, facing the goal: the keeper facing the kick
// on the line, the other keeper beside the box on the goal line, the next taker just behind
// the spot and the rest of both teams in two rows in the centre circle.
export const waitingSpot = (
  m: MatchState,
  so: Shootout,
  i: number,
  next: number | undefined
): { x: number; z: number; face: number } => {
  const p = m.players[i];
  const e = so.end;
  const toGoal = e > 0 ? 0 : Math.PI;
  if (p.role === 'gk') {
    if (p.side !== so.turn) return { x: e * (HALF_LENGTH - 0.3), z: 0, face: toGoal + Math.PI };
    return { x: e * (HALF_LENGTH - 0.6), z: -(BOX_HALF_WIDTH + 1.5), face: Math.PI / 2 };
  }
  if (i === next) return { x: shootoutSpot(so) - e * 2.5, z: 0.8, face: toGoal };
  const row = m.players
    .map((q, k) => ({ q, k }))
    .filter(({ q }) => q.side === p.side && !q.off && q.role !== 'gk')
    .map(({ k }) => k);
  const k = row.indexOf(i);
  return {
    x: e * (p.side === 0 ? 2.5 : 5),
    z: (k - (row.length - 1) / 2) * 1.4,
    face: toGoal,
  };
};
