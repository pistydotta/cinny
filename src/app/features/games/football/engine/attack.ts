/* eslint-disable no-param-reassign */
import { datan2, dcos, dsin } from '../../horde/engine/dmath';
import {
  attackDir,
  clamp,
  dist,
  goalX,
  keeperOf,
  laneSpace,
  len,
  loftTo,
  nearestOpponent,
  offsideLine,
  passTo,
  rand,
  shoot,
  teammates,
} from './actions';
import type { Move } from './ai';
import { ATTACK, CPU, HALF_LENGTH, HALF_WIDTH } from './data';
import { MatchState, Player } from './types';

// How the CPU attacks: where a team with the ball runs, and what a CPU carrier does with it. A
// carrier weighs every shot, pass and dribble by how much danger it leaves the other goal in and
// how likely it is to come off, and takes the best one. The level blurs that judgement
// (`CPU.blur`), so an easy side picks worse, not only slower.

const STAND: Move = { x: 0, z: 0, sprint: false };

// How dangerous having the ball at (x, z) is, 0 to about 0.6. `x` counts toward the goal
// attacked. It grows slowly up the pitch and fast near the goal, less from a tight angle.
const threat = (x: number, z: number): number => {
  const dx = HALF_LENGTH - x;
  const d = len(dx, z);
  const near = d / 14;
  const angle = d > 0.1 ? clamp(dx / d, 0, 1) : 1;
  return 0.0016 * (105 - d) + (0.45 * (0.35 + 0.65 * angle)) / (1 + near * near);
};

// The chance a shot from `d` meters goes in with only the keeper to beat.
const shotChance = (d: number): number => {
  const k = d / ATTACK.shot;
  return ATTACK.finish / (1 + k * k * k);
};

// Where a player runs while their side has the ball: forwards play on the shoulder of the last
// defender, and near the goal they and the midfielders fill the box for a ball across it.
export const attackSpot = (m: MatchState, i: number): [number, number] => {
  const p = m.players[i];
  const f = attackDir(m, p.side);
  const ballF = m.ball.x * f;
  const line = offsideLine(m, p.side) - ATTACK.onside;
  const near = Math.sign(m.ball.z) || 1;
  const wide = Math.abs(p.homeZ) > 14;
  const deep = ballF > ATTACK.deep;
  // homeZ is in the frame of the way they attack, as in shapeSpot.
  const own = p.homeZ;
  let x: number;
  let z: number;
  if (p.role === 'fwd') {
    // Now on the last defender's shoulder, now short for a pass to feet; the two in turns.
    const run = (m.tick + (own > 0 ? ATTACK.runEvery / 2 : 0)) % ATTACK.runEvery < ATTACK.run;
    x = Math.min(line - (run || deep ? 0 : ATTACK.short), ballF + 24, HALF_LENGTH - 6);
    z = own * 1.2 + m.ball.z * 0.25;
    // One to each post.
    if (deep) z = Math.sign(own) === near ? near * 2.5 : -near * 5;
  } else if (wide) {
    x = Math.min(line, ballF + 9, HALF_LENGTH - 9);
    z = own;
    if (deep && Math.sign(own) !== near) z = own * 0.45;
  } else {
    // One of the two in the middle goes with the attack, the other stays behind the ball.
    const joins = own < 0;
    x = joins ? Math.min(line, ballF + 5, HALF_LENGTH - 13) : Math.min(ballF - 7, 30);
    z = own * 0.8 + m.ball.z * 0.35;
  }
  return [x * f, clamp(z, -HALF_WIDTH + 3, HALF_WIDTH - 3)];
};

type Option = { value: number; act: () => void };

// Whether `q` gets to (x, z) before the other side does, as a chance.
const winsRace = (m: MatchState, q: Player, x: number, z: number): number => {
  let first = Infinity;
  m.players.forEach((o) => {
    if (o.side !== q.side && !o.off) first = Math.min(first, len(o.x - x, o.z - z));
  });
  return clamp(ATTACK.race + (first - len(q.x - x, q.z - z)) * 0.12, 0, 1);
};

const shotOption = (m: MatchState, i: number): Option | undefined => {
  const p = m.players[i];
  const cfg = CPU[m.setup.difficulty];
  const gx = goalX(m, p.side);
  const d = len(gx - p.x, -p.z);
  if (d > cfg.shootRange) return undefined;
  const angle = Math.abs(gx - p.x) / (d || 1);
  const k = m.players[keeperOf(m, (1 - p.side) as 0 | 1)];
  // The side of the goal the keeper leaves open.
  const across = (p.z * (gx - k.x)) / (gx - p.x || 1);
  const open = k.z > across ? -1 : 1;
  // Defenders in the way, the keeper aside.
  const goal = { ...p, x: gx, z: open * 2 };
  let space = 30;
  m.players.forEach((o) => {
    if (o.side === p.side || o.off || o === k) return;
    const lx = goal.x - p.x;
    const lz = goal.z - p.z;
    const t = clamp(((o.x - p.x) * lx + (o.z - p.z) * lz) / (lx * lx + lz * lz || 1), 0, 1);
    space = Math.min(space, len(p.x + lx * t - o.x, p.z + lz * t - o.z));
  });
  const clear = clamp(0.35 + space * 0.4, 0.35, 1);
  const scores = shotChance(d) * clear * (0.3 + 0.7 * angle);
  return {
    value: scores - (1 - scores) * ATTACK.loss * ATTACK.miss,
    act: () => {
      const side = rand(m) < cfg.eye ? open : -open;
      shoot(m, i, side * (0.5 + rand(m) * 0.4), 0.4 + rand(m) * 0.35, cfg.skill);
    },
  };
};

const passOptions = (m: MatchState, i: number): Option[] => {
  const p = m.players[i];
  const f = attackDir(m, p.side);
  const line = offsideLine(m, p.side);
  const out: Option[] = [];
  teammates(m, p.side).forEach((j) => {
    const q = m.players[j];
    if (j === i || q.role === 'gk') return;
    const d = dist(p, q);
    if (d < 5 || d > 42) return;
    const x = q.x * f;
    if (x > 0 && x > line) return;
    const space = laneSpace(m, p, q);
    // To feet.
    if (d < 34) {
      const room = clamp(nearestOpponent(m, q) / 5, 0.3, 1);
      const comes = clamp((space - 0.7) / 2.2, 0, 0.97) * (1 - d * 0.004);
      out.push({
        value: comes * threat(x, q.z) * (0.75 + 0.25 * room) - (1 - comes) * ATTACK.loss,
        act: () => passTo(m, i, j),
      });
    }
    // Into the space in front of them.
    const lead = Math.min(ATTACK.lead, HALF_LENGTH - 5 - x);
    if (x > -10 && lead > 3) {
      const spot = { ...q, x: q.x + f * lead };
      const comes =
        clamp((laneSpace(m, p, spot) - 0.6) / 2, 0, 0.95) * winsRace(m, q, spot.x, spot.z);
      out.push({
        value: comes * threat(x + lead, q.z) - (1 - comes) * ATTACK.loss,
        act: () => passTo(m, i, j, lead),
      });
    }
    // Over the defenders into the box, from out wide.
    if (p.x * f > ATTACK.deep && Math.abs(p.z) > 10 && Math.abs(q.z) < 9 && x > 38) {
      const comes = 0.45 * winsRace(m, q, q.x, q.z);
      out.push({
        value: comes * threat(x, q.z) - (1 - comes) * ATTACK.loss * 0.5,
        act: () => loftTo(m, i, q.x, q.z, j),
      });
    }
  });
  return out;
};

// The way to dribble: at goal, bending away from whoever is near.
const dribbleAim = (m: MatchState, p: Player): number => {
  const gx = goalX(m, p.side);
  const toGoal = len(gx - p.x, -p.z) || 1;
  let ax = (gx - p.x) / toGoal;
  let az = -p.z / toGoal;
  m.players.forEach((o) => {
    if (o.side === p.side || o.off) return;
    const d = dist(o, p);
    if (d > 6 || d < 0.01) return;
    ax += ((p.x - o.x) / d) * (6 - d) * 0.25;
    az += ((p.z - o.z) / d) * (6 - d) * 0.25;
  });
  if (Math.abs(p.z) > HALF_WIDTH - 4) az -= Math.sign(p.z) * 0.6;
  return datan2(az, ax);
};

// A CPU carrier's move this tick; a shot or a pass is made here.
export const cpuCarrier = (m: MatchState, i: number): Move => {
  const p = m.players[i];
  const cfg = CPU[m.setup.difficulty];
  const { side } = p;
  const f = attackDir(m, side);
  const pressure = nearestOpponent(m, p);

  if (m.think[side] <= 0) {
    m.think[side] = cfg.think;
    const aim = dribbleAim(m, p);
    m.aim[side] = aim;
    const keeps = clamp(ATTACK.keep + pressure * ATTACK.keepRoom, 0, 0.97);
    const ahead = clamp(p.x * f + dcos(aim) * f * ATTACK.stride, -HALF_LENGTH, HALF_LENGTH - 1);
    const carry =
      keeps * threat(ahead, p.z + dsin(aim) * ATTACK.stride) - (1 - keeps) * ATTACK.loss;
    let best = carry + 0.008;
    let act: (() => void) | undefined;
    const shot = shotOption(m, i);
    // The ball is brought under control before it is passed on; a shot can be first time.
    const passes = m.ball.held < cfg.settle ? [] : passOptions(m, i);
    [...(shot ? [shot] : []), ...passes].forEach((o) => {
      const value = o.value + (rand(m) - 0.5) * cfg.blur;
      if (value > best) {
        best = value;
        act = o.act;
      }
    });
    if (act) {
      act();
      return STAND;
    }
  }
  const a = m.aim[side];
  return { x: dcos(a), z: dsin(a), sprint: pressure > 2.5 };
};
