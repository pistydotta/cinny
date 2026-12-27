/* eslint-disable no-param-reassign */
import { attackDir, clamp, dist, len, ownGoalX, rand, teammates } from './actions';
import { attackSpot } from './attack';
import { CPU, HALF_WIDTH, HEAD_MAX } from './data';
import { landing } from './flight';
import { MatchState, Player, Side } from './types';

// The CPU: where every player without a person runs and when it tackles (the attack is
// attack.ts, the keepers keeper.ts). It sees the same state a person sees on screen,
// nothing hidden.

// `walk` is a scene's slow walk (scenes.ts), slower than any jog.
export type Move = { x: number; z: number; sprint: boolean; walk?: boolean };

const STAND: Move = { x: 0, z: 0, sprint: false };

// A unit direction toward (tx, tz) that slows down on arrival, as a fraction of full speed.
export const toward = (p: Player, tx: number, tz: number, sprint = false): Move => {
  const dx = tx - p.x;
  const dz = tz - p.z;
  const d = len(dx, dz);
  if (d < 0.4) return STAND;
  const k = Math.min(1, d / 2.5) / d;
  return { x: dx * k, z: dz * k, sprint: sprint && d > 4 };
};

// The ball, a moment ahead, for whoever runs to meet it.
export const ballAhead = (m: MatchState, t: number): [number, number] => {
  const { ball } = m;
  return [ball.x + ball.vx * t, ball.z + ball.vz * t];
};

// Where a player stands when not chasing the ball: the formation slot, slid up the pitch with
// the ball and toward its side, further forward when the team has it.
export const shapeSpot = (m: MatchState, i: number): [number, number] => {
  const p = m.players[i];
  const f = attackDir(m, p.side);
  const { ball } = m;
  const ballF = ball.x * f;
  const owner = ball.owner >= 0 ? m.players[ball.owner].side : -1;
  const attacking = owner === p.side;
  let tx = p.homeX * 0.62 + ballF * 0.45 + (attacking ? 12 : 0);
  if (p.role === 'def') tx = Math.min(tx, attacking ? ballF - 4 : ballF - 6);
  if (p.role === 'fwd' && attacking) tx = Math.max(tx, ballF + 3);
  if (!attacking && p.role !== 'fwd') tx -= 4;
  tx = clamp(tx, -46, 44);
  let tz = p.homeZ * (attacking ? 0.9 : 0.7) + ball.z * 0.3;
  tz = clamp(tz, -HALF_WIDTH + 3, HALF_WIDTH - 3);
  return [tx * f, tz];
};

// The outfield player of `side` nearest to where the ball is going.
// `skip` leaves out players already taken (the person's own, or other people's).
export const chaserOf = (m: MatchState, side: Side, skip: number | number[] = -1): number => {
  const skips = Array.isArray(skip) ? skip : [skip];
  const [bx, bz] = ballAhead(m, 0.3);
  let best = -1;
  let bestD = Infinity;
  teammates(m, side).forEach((i) => {
    const p = m.players[i];
    if (p.role === 'gk' || skips.includes(i) || p.action === 'fall') return;
    const d = len(p.x - bx, p.z - bz);
    if (d < bestD) {
      bestD = d;
      best = i;
    }
  });
  return best;
};

// Pressing: goal-side of the other team's carrier, or after a loose ball. A person holding the
// tackle button gets this too, sprinting only when they also hold sprint.
export const press = (m: MatchState, i: number, sprint: boolean): Move => {
  const p = m.players[i];
  const { ball } = m;
  if (ball.owner >= 0 && m.players[ball.owner].side !== p.side) {
    const c = m.players[ball.owner];
    const gx = ownGoalX(m, p.side);
    const d = len(gx - c.x, -c.z) || 1;
    return toward(p, c.x + ((gx - c.x) / d) * 0.9, c.z + (-c.z / d) * 0.9, sprint);
  }
  const [bx, bz] = ballAhead(m, 0.35);
  return toward(p, bx, bz, sprint);
};

// Off the ball: run to meet a pass meant for you, chase a ball nobody has, press the carrier,
// or keep the shape.
export const offBall = (m: MatchState, i: number, chasers: [number, number]): Move => {
  const p = m.players[i];
  const { ball } = m;
  if (ball.target === i && ball.owner < 0) {
    // A high ball is met where it comes down.
    if (ball.y > HEAD_MAX || ball.vy > 1) {
      const down = landing(ball);
      return toward(p, down.x, down.z, true);
    }
    const [bx, bz] = ballAhead(m, 0.25);
    return toward(p, bx, bz, true);
  }
  if (chasers[p.side] === i) return press(m, i, true);
  const has = ball.owner >= 0 ? ball.owner : ball.target;
  const attacking = has >= 0 && m.players[has].side === p.side && p.role !== 'def';
  const [tx, tz] = attacking ? attackSpot(m, i) : shapeSpot(m, i);
  return toward(p, tx, tz, dist(p, { x: tx, z: tz }) > (attacking ? 6 : 12));
};

// A CPU defender next to the carrier tries a tackle now and then, sometimes sliding in.
export const cpuTackle = (m: MatchState, i: number): 'stand' | 'slide' | undefined => {
  const p = m.players[i];
  const { ball } = m;
  if (ball.owner < 0 || p.busy > 0 || p.noTouch > 0) return undefined;
  const c = m.players[ball.owner];
  if (c.side === p.side || c.role === 'gk') return undefined;
  const d = dist(p, c);
  const cfg = CPU[m.setup.difficulty];
  if (d < 1.4 && rand(m) < cfg.tackle / 30) return 'stand';
  if (d < 3 && d > 1.5 && rand(m) < cfg.tackle / 40) return 'slide';
  return undefined;
};
