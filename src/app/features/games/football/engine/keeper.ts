/* eslint-disable no-param-reassign */
import { datan2 } from '../../horde/engine/dmath';
import {
  attackDir,
  clamp,
  dist,
  inOwnBox,
  laneSpace,
  len,
  loft,
  ownGoalX,
  passTo,
  rand,
  teammates,
} from './actions';
import type { Move } from './ai';
import {
  BOX_DEPTH,
  BOX_HALF_WIDTH,
  CPU,
  DIVE_TICKS,
  DT,
  GOAL_HALF_WIDTH,
  GOAL_HEIGHT,
  GRAVITY,
  HALF_LENGTH,
  HEAD_MAX,
  KEEPER,
  KEEPER_HOLD,
  PENALTY_SAVE_DROP,
} from './data';
import { copyFlight, fly } from './flight';
import { MatchState, Player, Side } from './types';

// The keepers. Every tick one runs the ball's path ahead (flight.ts) and picks, in this order:
// a loose ball they reach first, a ball going in (whoever kicked it and with whatever button),
// a carrier alone in front of them, and otherwise their place between the ball and the goal.
// Whether a ball they get to is kept out depends on how far they had to stretch and its pace.

const STAND: Move = { x: 0, z: 0, sprint: false };

// Straight to a spot, slowing only at the end: a keeper's small steps matter.
const go = (p: Player, x: number, z: number, sprint = false): Move => {
  const dx = x - p.x;
  const dz = z - p.z;
  const d = len(dx, dz);
  if (d < 0.12) return STAND;
  const k = Math.min(1, d / 0.8) / d;
  return { x: dx * k, z: dz * k, sprint: sprint && d > 1.5 };
};

type Spot = { x: number; z: number; t: number };

// Side-steps toward a ball on its way, facing it; one dropping behind the keeper is run after.
const shuffle = (p: Player, at: Spot, gap: number): Move => {
  if (gap > 4 && at.t > 0.7) return go(p, at.x, at.z, true);
  const move = go(p, at.x, at.z);
  return { ...move, x: move.x * KEEPER.shuffle, z: move.z * KEEPER.shuffle };
};

// Where to meet a ball on its way into the goal: the point of its path that asks the least of
// the keeper. Undefined when it isn't going in, or stops short.
const danger = (m: MatchState, p: Player): Spot | undefined => {
  const end = Math.sign(ownGoalX(m, p.side));
  if (m.ball.vx * end < 1) return undefined;
  const b = copyFlight(m.ball);
  let best: Spot | undefined;
  let bestPace = Infinity;
  let bestGap = Infinity;
  for (let n = 1; n <= KEEPER.sight; n += 1) {
    fly(b);
    if (b.x * end >= HALF_LENGTH)
      return Math.abs(b.z) < GOAL_HALF_WIDTH + 0.3 && b.y < GOAL_HEIGHT + 0.2 ? best : undefined;
    if (b.y < KEEPER.top && b.x * end < HALF_LENGTH - 0.3) {
      // A ball up high is a stretch: a later, lower point may be the better one.
      const gap = dist(p, b) + Math.max(0, b.y - 1.8) * 4;
      const pace = Math.max(0, gap - 0.6) / (n * DT);
      if (pace < bestPace || (pace === bestPace && gap < bestGap)) {
        best = { x: b.x, z: b.z, t: n * DT };
        bestPace = pace;
        bestGap = gap;
      }
    }
  }
  return undefined;
};

// Where the keeper gets a loose ball in the box before any opponent, in the air (hands reach
// above heads) or on the ground.
const claim = (m: MatchState, p: Player): Spot | undefined => {
  const gx = ownGoalX(m, p.side);
  if (Math.abs(m.ball.x - gx) > BOX_DEPTH + 25) return undefined;
  const { target } = m.ball;
  // A pass back to a defender is theirs.
  if (target >= 0 && m.players[target].side === p.side && m.players[target] !== p) return undefined;
  const rivals = m.players.filter((o) => o.side !== p.side && !o.off);
  const b = copyFlight(m.ball);
  for (let n = 1; n <= KEEPER.sight; n += 1) {
    fly(b);
    const t = n * DT;
    if (Math.abs(b.x) > HALF_LENGTH) return undefined;
    const inside =
      Math.abs(b.x - gx) < BOX_DEPTH - 1.5 && Math.abs(b.z) < Math.min(BOX_HALF_WIDTH - 4, 16);
    if (inside && b.y < KEEPER.top && dist(p, b) - 0.9 < KEEPER.rush * t)
      return { x: b.x, z: b.z, t };
    if (b.y < HEAD_MAX && rivals.some((o) => dist(o, b) - 0.8 < KEEPER.rush * t)) return undefined;
  }
  return undefined;
};

// The CPU's level, for a keeper of a side nobody plays.
const nudge = (m: MatchState, side: Side) =>
  m.setup.slots.includes(side) ? 0 : CPU[m.setup.difficulty].skill;

// Ticks from a kick to the keeper moving for it.
const reaction = (m: MatchState, p: Player) =>
  KEEPER.react - p.skill * KEEPER.reactSkill - nudge(m, p.side) * KEEPER.reactSkill;

const dive = (p: Player, x: number, z: number, speed: number) => {
  const d = len(x - p.x, z - p.z) || 1;
  p.action = 'dive';
  p.busy = DIVE_TICKS;
  p.actX = (x - p.x) / d;
  p.actZ = (z - p.z) / d;
  p.vx = p.actX * speed;
  p.vz = p.actZ * speed;
};

// Between the ball and the middle of the goal, `out` meters off it.
const guard = (m: MatchState, p: Player, out: number): Move => {
  const gx = ownGoalX(m, p.side);
  const bx = m.ball.x - gx;
  const d = len(bx, m.ball.z) || 1;
  return go(p, gx + (bx / d) * out, clamp((m.ball.z / d) * out, -GOAL_HALF_WIDTH, GOAL_HALF_WIDTH));
};

// The keeper with the ball in their hands, or -1. Nobody may challenge them for it.
export const inHands = (m: MatchState): number => {
  const i = m.ball.owner;
  if (i < 0 || m.phase !== 'play') return -1;
  const p = m.players[i];
  return p.role === 'gk' && inOwnBox(m, p.side, p.x, p.z) ? i : -1;
};

// Opponents step back from a keeper with the ball in hand: standing against them, they headed
// the throw straight into the goal.
export const giveRoom = (m: MatchState): void => {
  const i = inHands(m);
  if (i < 0) return;
  const k = m.players[i];
  m.players.forEach((p) => {
    if (p.off || p.side === k.side) return;
    const d = dist(p, k);
    if (d >= KEEPER.room) return;
    const ux = d > 0.01 ? (p.x - k.x) / d : attackDir(m, k.side);
    const uz = d > 0.01 ? (p.z - k.z) / d : 0;
    const inward = Math.min(0, p.vx * ux + p.vz * uz);
    p.vx -= inward * ux;
    p.vz -= inward * uz;
    const back = Math.min(KEEPER.room - d, 5 * DT) - inward * DT;
    p.x += ux * back;
    p.z += uz * back;
  });
};

// Whether the carrier has nobody between them and the goal but the keeper.
const alone = (m: MatchState, carrier: Player, side: Side): boolean => {
  const gx = ownGoalX(m, side);
  const d = len(gx - carrier.x, carrier.z);
  return !teammates(m, side).some((j) => {
    const q = m.players[j];
    return q.role !== 'gk' && dist(q, carrier) < 4 && len(gx - q.x, q.z) < d;
  });
};

export const keeper = (m: MatchState, i: number): Move => {
  const p = m.players[i];
  const { ball } = m;
  const f = attackDir(m, p.side);

  if (ball.owner === i) {
    if (ball.held < KEEPER_HOLD) return STAND;
    const backs = teammates(m, p.side).filter((j) => m.players[j].role === 'def');
    const free = backs
      .map((j) => ({ j, s: laneSpace(m, p, m.players[j]) }))
      .sort((a, b) => b.s - a.s)[0];
    if (free && free.s > 6) passTo(m, i, free.j);
    else loft(m, i, datan2((rand(m) - 0.5) * 30, f * 40), 45 + rand(m) * 10);
    return STAND;
  }

  const d = len(ball.x - ownGoalX(m, p.side), ball.z);
  const place = guard(m, p, Math.min(5.5, 1.2 + d * 0.06));
  if (m.phase !== 'play') return place;

  if (ball.owner < 0) {
    const mine = claim(m, p);
    if (mine && len(ball.vx, ball.vz) < KEEPER.slow) return go(p, mine.x, mine.z, true);
    const at = danger(m, p);
    if (at) {
      if (m.tick - ball.struck < reaction(m, p)) return place;
      const gap = dist(p, at);
      if (gap < KEEPER.step) return go(p, at.x, at.z);
      // On the feet for as long as there is time, then the dive.
      if (at.t > Math.max(0.3, (gap - 0.5) / KEEPER.dive + 0.05)) return shuffle(p, at, gap);
      dive(p, at.x, at.z, Math.min(KEEPER.dive, (gap - 0.4) / at.t));
      return STAND;
    }
    return mine ? go(p, mine.x, mine.z, true) : place;
  }

  const c = m.players[ball.owner];
  if (c.side === p.side) return place;
  const free = alone(m, c, p.side);
  // Close enough and in the box: go for the feet. Further off, a carrier through on goal is met
  // some way out, which leaves them less of it to aim at.
  if (inOwnBox(m, p.side, ball.x, ball.z) && d < 15 && dist(p, ball) < (free ? 7 : 2.5))
    return go(p, ball.x + c.vx * 0.15, ball.z + c.vz * 0.15, true);
  return free && d < 24 ? guard(m, p, Math.min(5.5, 1.2 + d * 0.14)) : place;
};

// A keeper on a carrier's ball goes down for it: true when this tick is the moment.
export const goesForFeet = (m: MatchState, i: number): boolean => {
  const p = m.players[i];
  const { ball } = m;
  if (m.phase !== 'play' || ball.owner < 0 || p.busy > 0 || p.noTouch > 0) return false;
  if (m.players[ball.owner].side === p.side || !inOwnBox(m, p.side, ball.x, ball.z)) return false;
  return dist(p, ball) < KEEPER.feet && rand(m) < 0.25;
};

// The dive at the feet: whether the ball is theirs. If not they are down, and beaten.
export const takesFromFeet = (m: MatchState, i: number): boolean => {
  const p = m.players[i];
  const c = m.players[m.ball.owner];
  dive(p, m.ball.x, m.ball.z, 3);
  p.face = datan2(p.actZ, p.actX);
  const won = rand(m) < clamp(0.8 + (p.skill - c.skill) * 0.4 + nudge(m, p.side), 0.35, 0.92);
  if (won) p.busy = 30;
  else p.noTouch = 30;
  return won;
};

// Whether a fast ball in reach has come as near the keeper as it will: hands meet it there, not
// a stride early. Not later than the last tick before the line.
export const atHand = (m: MatchState, p: Player): boolean => {
  const { ball } = m;
  const vx = ball.vx - p.vx;
  const vz = ball.vz - p.vz;
  const v2 = vx * vx + vz * vz;
  if (v2 < 64) return true;
  if (Math.abs(ball.x + ball.vx * DT) >= HALF_LENGTH) return true;
  return -((ball.x - p.x) * vx + (ball.z - p.z) * vz) / v2 <= DT;
};

// How far the keeper stretches for a ball passing them: 0 at the body, 1 at the fingertips.
const stretch = (m: MatchState, p: Player, reach: number): number => {
  const { ball } = m;
  const vx = ball.vx - p.vx;
  const vz = ball.vz - p.vz;
  const v = len(vx, vz) || 1;
  const past = Math.abs((ball.x - p.x) * vz - (ball.z - p.z) * vx) / v;
  return clamp(Math.max((past - 0.4) / (reach - 0.4), (ball.y - 2) / 0.5), 0, 1);
};

// The ball pushed away: round the post or over the bar when at full stretch, otherwise out to
// the side, away from whoever follows up.
const parry = (m: MatchState, p: Player, far: number) => {
  const { ball } = m;
  const end = Math.sign(ownGoalX(m, p.side));
  const off = ball.z - p.z;
  let side = Math.sign(off);
  if (Math.abs(off) < 0.2) side = Math.abs(p.z) > 0.5 ? Math.sign(p.z) : Math.sign(rand(m) - 0.5);
  if (side === 0) side = 1;
  const toLine = Math.max(0.2, HALF_LENGTH - ball.x * end);
  const round = ((GOAL_HALF_WIDTH + 0.7 - Math.abs(ball.z)) / toLine) * 3;
  if (far > 0.45 && ball.y > 1.7) {
    const t = toLine / 5;
    ball.vx = end * 5;
    ball.vz *= 0.2;
    ball.vy = (GOAL_HEIGHT + 0.6 - ball.y) / t + (GRAVITY * t) / 2;
  } else if (far > 0.45 && Math.sign(ball.z) === side && round < 9) {
    ball.vx = end * 3;
    ball.vz = side * Math.max(4, round);
    ball.vy = 1;
  } else {
    ball.vx = -end * (1.5 + rand(m) * 2);
    ball.vz = side * (7 + rand(m) * 3);
    ball.vy = 1.5 + rand(m) * 2;
  }
  ball.shot = false;
  ball.target = -1;
  ball.struck = m.tick;
};

// A keeper's hands on a ball struck hard: caught, pushed away, or not enough to stop it.
export const save = (m: MatchState, i: number, reach: number): 'caught' | 'parried' | 'beaten' => {
  const p = m.players[i];
  const { ball } = m;
  const pace = len(ball.vx - p.vx, ball.vz - p.vz);
  const far = stretch(m, p, reach);
  const spot = m.penalty && m.penalty.struck >= 0 ? PENALTY_SAVE_DROP : 0;
  const hard = Math.max(0, pace - 16) * 0.01;
  const chance =
    0.98 - far * (KEEPER.stretch + hard * 2 - (p.skill - 0.6) * 0.4 - nudge(m, p.side)) - spot;
  if (rand(m) > clamp(chance, 0.05, 0.98)) {
    p.noTouch = 30;
    return 'beaten';
  }
  if (rand(m) < clamp(1.15 - far * 0.8 - Math.max(0, pace - 14) * 0.06, 0, 0.97)) return 'caught';
  parry(m, p, far);
  ball.lastSide = p.side;
  ball.lastPlayer = i;
  p.noTouch = 20;
  // Back up quickly for the rebound.
  if (p.action === 'dive') p.busy = Math.min(p.busy, 26);
  return 'parried';
};
