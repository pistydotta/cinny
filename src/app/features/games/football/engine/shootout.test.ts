/* eslint-disable no-param-reassign */
import { describe, expect, it } from 'vitest';
import { keeperOf } from './actions';
import { createMatch, step, winnerOf } from './match';
import { GOAL_HALF_WIDTH, HALF_LENGTH, MATCH_SECONDS } from './data';
import { shootoutWinner } from './shootout';
import { Input, MatchSetup, MatchState, NO_INPUT, Side } from './types';

const setup = (seed: number, over: Partial<MatchSetup> = {}): MatchSetup => ({
  seed,
  teams: ['brasil', 'argentina'],
  slots: [],
  halfMinutes: 3,
  difficulty: 'normal',
  shootout: true,
  ...over,
});

// A match a moment from full time, level at 1–1.
const nearlyOver = (s: MatchSetup): MatchState => {
  const m = createMatch(s);
  for (let t = 0; t < 200; t += 1)
    step(
      m,
      s.slots.map(() => NO_INPUT)
    );
  Object.assign(m, { half: 2, clock: MATCH_SECONDS - 0.01, phase: 'play', score: [1, 1] });
  m.restart = undefined;
  m.penalty = undefined;
  m.wait = 0;
  Object.assign(m.ball, { owner: -1, shot: false, vx: 0, vz: 0, x: 0, z: 0 });
  return m;
};

const run = (m: MatchState, input: (m: MatchState) => Input[], ticks = 40000) => {
  for (let t = 0; t < ticks && m.phase !== 'over'; t += 1) step(m, input(m));
  return m;
};

describe('penalty shootout', () => {
  it('knows when a shootout is won', () => {
    const k = (s: string) => [...s].map((c) => c === 'x');
    expect(shootoutWinner([k('xxx'), k('---')])).toBe(0);
    expect(shootoutWinner([k('xxx'), k('--')])).toBeUndefined();
    expect(shootoutWinner([k('xxxx-'), k('xxxx')])).toBeUndefined();
    expect(shootoutWinner([k('xxxx-'), k('xxxxx')])).toBe(1);
    expect(shootoutWinner([k('xxxxx'), k('xxxxx')])).toBeUndefined();
    expect(shootoutWinner([k('xxxxxx'), k('xxxxx')])).toBeUndefined();
    expect(shootoutWinner([k('xxxxxx'), k('xxxxx-')])).toBe(0);
    expect(shootoutWinner([k('xxxxx-'), k('xxxxxx')])).toBe(1);
  });

  it('settles a draw with penalties at one end, without touching the score', () => {
    [1, 2, 3].forEach((seed) => {
      const m = run(nearlyOver(setup(seed)), () => []);
      expect(m.phase).toBe('over');
      expect(m.score).toEqual([1, 1]);
      const so = m.shootout;
      expect(so).toBeDefined();
      if (!so) return;
      const [a, b] = so.kicks;
      expect(a.length + b.length).toBeGreaterThanOrEqual(6);
      expect(Math.abs(a.length - b.length)).toBeLessThanOrEqual(1);
      expect(so.winner).toBe(shootoutWinner(so.kicks));
      expect(winnerOf(m)).toBe(so.winner);
      expect(m.clock).toBe(MATCH_SECONDS);
    });
  });

  it('lets a draw stand without the option', () => {
    const m = run(nearlyOver(setup(1, { shootout: false })), () => []);
    expect(m.phase).toBe('over');
    expect(m.shootout).toBeUndefined();
    expect(winnerOf(m)).toBeUndefined();
  });

  it('steps a copy of a shootout identically', () => {
    const m = nearlyOver(setup(4));
    run(m, () => [], 1500);
    expect(m.shootout).toBeDefined();
    const copy = structuredClone(m);
    run(m, () => [], 3000);
    run(copy, () => [], 3000);
    expect(copy.tick).toBe(m.tick);
    expect(copy.rng).toBe(m.rng);
    expect(copy.ball.x).toBe(m.ball.x);
    expect(copy.shootout).toEqual(m.shootout);
  });

  it('gives each side’s person the taker and the keeper in turn', () => {
    const m = nearlyOver(setup(5, { slots: [0, 1] }));
    let checked = 0;
    run(
      m,
      (s) => {
        const pen = s.penalty;
        if (pen && s.phase === 'restart' && !s.restart?.going) {
          const shooter = s.players[pen.taker].side;
          expect(s.people[shooter].control).toBe(pen.taker);
          expect(s.people[1 - shooter].control).toBe(pen.keeper);
          checked += 1;
        }
        // The shooter holds shoot to the near post; the keeper steps toward +z and holds it.
        const inputs = [0, 1].map((side) => {
          if (!pen) return NO_INPUT;
          const shooting = s.players[pen.taker].side === side;
          return shooting
            ? { ...NO_INPUT, mz: 100, shoot: s.tick % 40 < 30 }
            : { ...NO_INPUT, mz: 100 };
        });
        return inputs;
      },
      12000
    );
    const so = m.shootout;
    expect(checked).toBeGreaterThan(0);
    expect(so?.kicks[0].length).toBeGreaterThan(0);
    // Every kick went the way the keeper held: some were saved.
    const missed = [0, 1].map((side) => so?.kicks[side].filter((x) => !x).length ?? 0);
    expect(missed[0] + missed[1]).toBeGreaterThan(0);
  });
});

describe('penalty duel', () => {
  // A penalty for side 0 at the +x end (first half), a person on each side.
  const penalty = (): MatchState => {
    const m = createMatch(setup(3, { slots: [0, 1], shootout: false }));
    m.players.forEach((p, i) => {
      p.x = p.side === 0 ? -30 - i : 30 + (i % 11);
      p.z = (i % 11) * 4 - 20;
    });
    const keeper = keeperOf(m, 1);
    Object.assign(m.players[keeper], { x: HALF_LENGTH - 0.3, z: 0, face: Math.PI });
    const taker = 9;
    Object.assign(m.players[taker], { x: HALF_LENGTH - 11.6, z: 0, face: 0 });
    Object.assign(m.ball, { x: HALF_LENGTH - 11, z: 0, y: 0.11, owner: -1, vx: 0, vz: 0 });
    m.phase = 'restart';
    m.restart = { kind: 'penalty', side: 0, x: HALF_LENGTH - 11, z: 0, taker };
    m.penalty = { keeper, taker, struck: -1 };
    m.wait = 30;
    m.people[0].control = taker;
    return m;
  };

  it('hands the keeper to the defending person, who steps along the line', () => {
    const m = penalty();
    const { keeper } = m.penalty ?? { keeper: -1 };
    for (let t = 0; t < 20; t += 1) step(m, [NO_INPUT, { ...NO_INPUT, mz: -100 }]);
    expect(m.people[1].control).toBe(keeper);
    const k = m.players[keeper];
    expect(k.z).toBeLessThan(-0.3);
    expect(k.z).toBeGreaterThan(-(GOAL_HALF_WIDTH - 0.9));
    expect(Math.abs(k.x - (HALF_LENGTH - 0.3))).toBeLessThan(0.2);
    // Facing the kick, not where it steps.
    expect(Math.cos(k.face)).toBeLessThan(-0.9);
  });

  it('dives the way the keeper holds as the ball is struck, and plays on after', () => {
    const m = penalty();
    const { keeper } = m.penalty ?? { keeper: -1 };
    const kick = (shoot: boolean): Input[] => [
      { ...NO_INPUT, mz: -100, shoot },
      { ...NO_INPUT, mz: 100 },
    ];
    // Wait at the middle, then the taker charges and lets go.
    for (let t = 0; t < 30; t += 1) step(m, [NO_INPUT, NO_INPUT]);
    for (let t = 0; t < 30 && m.phase === 'restart'; t += 1) step(m, kick(true));
    for (let t = 0; t < 30 && m.phase === 'restart'; t += 1) step(m, kick(false));
    expect(m.phase).toBe('play');
    const k = m.players[keeper];
    expect(k.action).toBe('dive');
    expect(k.actZ).toBe(1);
    for (let t = 0; t < 200 && m.penalty; t += 1) step(m, [NO_INPUT, NO_INPUT]);
    expect(m.penalty).toBeUndefined();
  });

  it('lets the keeper guess early with a button', () => {
    const m = penalty();
    const { keeper } = m.penalty ?? { keeper: -1 };
    step(m, [NO_INPUT, { ...NO_INPUT, mz: 100 }]);
    step(m, [NO_INPUT, { ...NO_INPUT, mz: 100, shoot: true }]);
    expect(m.phase).toBe('restart');
    expect(m.players[keeper].action).toBe('dive');
    expect(m.players[keeper].actZ).toBe(1);
  });

  it('leaves a side nobody plays to the CPU keeper', () => {
    const m = createMatch(setup(3, { slots: [0], shootout: false }));
    const keeper = keeperOf(m, 1 as Side);
    m.penalty = { keeper, taker: 9, struck: -1 };
    m.phase = 'restart';
    m.restart = { kind: 'penalty', side: 0, x: HALF_LENGTH - 11, z: 0, taker: 9 };
    step(m, [NO_INPUT]);
    expect(m.people[0].control).not.toBe(keeper);
  });
});
