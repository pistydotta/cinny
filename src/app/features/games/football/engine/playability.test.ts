/* eslint-disable no-param-reassign */
import { describe, expect, it } from 'vitest';
import { attackDir, dist, inOwnBox, keeperOf, loft, offsideLine, release, shoot } from './actions';
import { DRIBBLE_GAP, HALF_LENGTH, HALF_WIDTH } from './data';
import { createMatch, step } from './match';
import { Input, MatchState, NO_INPUT, Player, Side } from './types';

// How the game plays, one situation at a time: a shooter, the keeper and nobody else in the way.
// Each is a share over many seeds: a change that moves one of these changed how the game plays.

const SHOOTER = 9;
const SEEDS = Array.from({ length: 60 }, (_, k) => k + 1);

// Play is on, side 0 attacks +x with the ball at the shooter's feet, side 1's keeper stands where
// keepers stand and everyone else is far off and leaves the ball alone.
const duel = (seed: number, fromGoal: number, z: number, person = false): MatchState => {
  const m = createMatch({
    seed,
    teams: ['flamengo', 'palmeiras'],
    slots: person ? [0] : [],
    halfMinutes: 3,
    difficulty: 'normal',
  });
  m.phase = 'play';
  m.restart = undefined;
  m.wait = 0;
  m.players.forEach((p, i) => {
    if (!p.off && p.role !== 'gk') Object.assign(p, { x: -45, z: -30 + i * 2, noTouch: 1e6 });
  });
  const x = HALF_LENGTH - fromGoal;
  Object.assign(m.players[SHOOTER], { x, z, vx: 0, vz: 0, face: 0, noTouch: 0 });
  Object.assign(m.ball, { x: x + DRIBBLE_GAP, z, vx: 0, vy: 0, vz: 0, owner: SHOOTER });
  Object.assign(m.players[keeperOf(m, 1)], { x: HALF_LENGTH - 2, z: 0, vx: 0, vz: 0 });
  if (person) m.people[0].control = SHOOTER;
  return m;
};

const keeperIn = (m: MatchState) => m.players[keeperOf(m, 1)];

type End = 'goal' | 'keeper' | 'out' | 'nothing';

// Plays on until the ball is in, out, or with the keeper.
const outcome = (m: MatchState, ticks = 300, input: Input = NO_INPUT): End => {
  for (let t = 0; t < ticks; t += 1) {
    step(m, [input]);
    if (m.phase === 'goal') return 'goal';
    if (m.events.some((e) => e.type === 'save') || m.ball.owner === keeperOf(m, 1)) return 'keeper';
    if (m.phase === 'restart') return 'out';
  }
  return 'nothing';
};

const share = (ends: End[], end: End) => ends.filter((e) => e === end).length / ends.length;

describe('football keepers', () => {
  it('keep out most soft shots', () => {
    const ends = SEEDS.map((seed) => {
      const m = duel(seed, 18, 0);
      shoot(m, SHOOTER, 0.5, 0.3);
      return outcome(m);
    });
    expect(share(ends, 'keeper')).toBeGreaterThan(0.75);
  });

  it('stop a shot straight at them', () => {
    const ends = SEEDS.map((seed) => {
      const m = duel(seed, 16, 0);
      release(m, SHOOTER, 26, 1.5, 0, { shot: true });
      return outcome(m);
    });
    expect(share(ends, 'goal')).toBeLessThan(0.05);
  });

  it('are beaten more by a shot into the corner than by one near them', () => {
    const scored = (aim: number) =>
      share(
        SEEDS.map((seed) => {
          const m = duel(seed, 14, 0);
          shoot(m, SHOOTER, 0.7, aim);
          return outcome(m);
        }),
        'goal'
      );
    expect(scored(0)).toBeLessThan(0.15);
    expect(scored(1)).toBeGreaterThan(scored(0) + 0.2);
  });

  it('get room from the other side with the ball in their hands', () => {
    const m = duel(7, 14, 0);
    const keeper = keeperIn(m);
    Object.assign(m.ball, { x: keeper.x - 1, y: 1, z: 0, vx: 3, owner: -1 });
    while (m.ball.owner !== keeperOf(m, 1)) step(m, [NO_INPUT]);
    Object.assign(m.players[SHOOTER], { x: keeper.x - 1, z: keeper.z });
    for (let t = 0; t < 30; t += 1) step(m, [NO_INPUT]);
    expect(m.ball.owner).toBe(keeperOf(m, 1));
    expect(dist(m.players[SHOOTER], keeper)).toBeGreaterThan(3.5);
  });

  it('dive at any ball going in, not only one kicked with shoot', () => {
    const ends = SEEDS.map((seed) => {
      const m = duel(seed, 18, 0);
      const way = seed % 2 ? 1 : -1;
      release(m, SHOOTER, 16, 0.3, way * 2.5, { shot: false });
      return outcome(m);
    });
    expect(share(ends, 'keeper')).toBeGreaterThan(0.5);
  });

  it('pick up a weak shot that stops in the box', () => {
    const m = duel(3, 14, 0);
    release(m, SHOOTER, 6, 0, 0, { shot: true });
    // Whoever kicked it is gone, or they would be the one to reach it.
    Object.assign(m.players[SHOOTER], { x: -45, z: 0, noTouch: 1e6 });
    expect(outcome(m, 900)).toBe('keeper');
  });

  it('take the ball off a player who runs straight into them', () => {
    const lost = SEEDS.filter((seed) => {
      const m = duel(seed, 18, 0, true);
      for (let t = 0; t < 200 && m.ball.owner === SHOOTER; t += 1)
        step(m, [{ ...NO_INPUT, mx: 100, sprint: true }]);
      return m.ball.owner !== SHOOTER && m.phase !== 'goal';
    });
    expect(lost.length / SEEDS.length).toBeGreaterThan(0.5);
  });

  it('come out for a high ball nobody else is near', () => {
    const m = duel(4, 40, 0);
    Object.assign(m.ball, { x: HALF_LENGTH - 7, y: 9, z: 0, vy: 0, owner: -1 });
    m.players[SHOOTER].noTouch = 1e6;
    const from = { x: keeperIn(m).x, z: keeperIn(m).z };
    while (m.ball.y > 2.1) step(m, [NO_INPUT]);
    expect(inOwnBox(m, 1, m.ball.x, m.ball.z)).toBe(true);
    expect(dist(keeperIn(m), from)).toBeGreaterThan(2);
  });
});

describe('football ball', () => {
  it('counts as a goal when carried over the line', () => {
    const m = duel(5, 14, 2.5, true);
    keeperIn(m).x = 0;
    expect(outcome(m, 300, { ...NO_INPUT, mx: 100, sprint: true })).toBe('goal');
  });

  it('is out when carried over the touchline', () => {
    const m = duel(6, HALF_LENGTH, HALF_WIDTH - 4, true);
    expect(outcome(m, 300, { ...NO_INPUT, mz: 100, sprint: true })).toBe('out');
  });

  it('goes where a shot is aimed whichever way the shooter faces', () => {
    const crossing = (face: number) => {
      const zs = SEEDS.map((seed) => {
        const m = duel(seed, 14, 0);
        m.players[SHOOTER].face = face;
        m.ball.x = m.players[SHOOTER].x + Math.cos(face) * DRIBBLE_GAP;
        m.ball.z = Math.sin(face) * DRIBBLE_GAP;
        shoot(m, SHOOTER, 0.8, 0.5);
        const { ball } = m;
        return ball.z + (ball.vz / ball.vx) * (HALF_LENGTH - ball.x);
      });
      return zs.reduce((a, b) => a + b, 0) / zs.length;
    };
    expect(Math.abs(crossing(Math.PI / 2) - crossing(-Math.PI / 2))).toBeLessThan(0.2);
  });

  it('lands a long ball near where it was sent', () => {
    const m = duel(4, HALF_LENGTH + 20, 0);
    const from = m.ball.x;
    loft(m, SHOOTER, 0, 40);
    // Until its first bounce, the only time it speeds up again.
    let { vy } = m.ball;
    do {
      vy = m.ball.vy;
      step(m, [NO_INPUT]);
    } while (m.ball.vy < vy);
    expect(Math.abs(m.ball.x - from - 40)).toBeLessThan(4);
  });
});

describe('football CPU attack', () => {
  const cpuMatch = (seed: number) =>
    createMatch({
      seed,
      teams: ['flamengo', 'palmeiras'],
      slots: [],
      halfMinutes: 4,
      difficulty: 'normal',
    });

  it('works the ball into the box and scores about twice a match', () => {
    const matches = 8;
    let goals = 0;
    let inBox = 0;
    for (let seed = 1; seed <= matches; seed += 1) {
      const m = cpuMatch(seed);
      let was = false;
      while (m.phase !== 'over') {
        step(m, []);
        const carrier = m.ball.owner >= 0 ? m.players[m.ball.owner] : undefined;
        const now =
          !!carrier &&
          m.phase === 'play' &&
          inOwnBox(m, carrier.side === 0 ? 1 : 0, m.ball.x, m.ball.z);
        if (now && !was) inBox += 1;
        was = now;
      }
      goals += m.score[0] + m.score[1];
    }
    expect(goals / matches).toBeGreaterThan(1);
    expect(goals / matches).toBeLessThan(4);
    expect(inBox / matches).toBeGreaterThan(1.5);
  });

  it('shoots when alone in front of the goal', () => {
    const shots = SEEDS.filter((seed) => {
      const m = duel(seed, 10, 0);
      for (let t = 0; t < 60; t += 1) {
        step(m, []);
        if (m.ball.shot) return true;
      }
      return false;
    });
    expect(shots.length / SEEDS.length).toBeGreaterThan(0.8);
  });

  it('keeps forwards onside while their side has the ball', () => {
    const onside: boolean[] = [];
    const m = cpuMatch(3);
    const look = (p: Player, side: Side) => {
      const x = p.x * attackDir(m, side);
      if (p.side === side && p.role === 'fwd' && !p.off && x > 0)
        onside.push(x <= offsideLine(m, side) + 0.2);
    };
    while (m.phase !== 'over') {
      step(m, []);
      const carrier = m.ball.owner >= 0 ? m.players[m.ball.owner] : undefined;
      if (carrier && m.phase === 'play' && m.ball.held > 20)
        for (let i = 0; i < m.players.length; i += 1) look(m.players[i], carrier.side);
    }
    expect(onside.length).toBeGreaterThan(100);
    expect(onside.filter(Boolean).length / onside.length).toBeGreaterThan(0.85);
  });
});
