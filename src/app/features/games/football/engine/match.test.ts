import { describe, expect, it } from 'vitest';
import { createMatch, step } from './match';
import { CIRCLE_RADIUS, HALF_LENGTH, HALF_WIDTH } from './data';
import { TEAMS, keeperKit, matchKits, teamById } from './teams';
import { Input, MatchSetup, MatchState, NO_INPUT } from './types';

const setup = (seed: number, over: Partial<MatchSetup> = {}): MatchSetup => ({
  seed,
  teams: ['flamengo', 'palmeiras'],
  slots: [],
  halfMinutes: 3,
  difficulty: 'normal',
  ...over,
});

const play = (
  m: MatchState,
  ticks = Infinity,
  input: (m: MatchState) => Input = () => NO_INPUT
) => {
  for (let t = 0; t < ticks && m.phase !== 'over'; t += 1) step(m, [input(m), NO_INPUT]);
  return m;
};

const fingerprint = (m: MatchState) =>
  [m.tick, m.score.join(':'), m.ball.x.toFixed(6), m.ball.z.toFixed(6), m.rng].join('|');

describe('football match', () => {
  it('plays a whole CPU match to the final whistle', () => {
    const m = play(createMatch(setup(7)));
    expect(m.phase).toBe('over');
    expect(m.clock).toBe(90 * 60);
    expect(m.half).toBe(2);
  });

  it('never moves anyone in one go: restarts send the taker, the wall and the keeper running', () => {
    let restarts = 0;
    [7, 11, 12].forEach((seed) => {
      const m = createMatch(setup(seed));
      while (m.phase !== 'over') {
        const before = m.players.map((p) => ({ x: p.x, z: p.z, off: p.off }));
        // The kick-off lines both teams up after a goal or half time, and a substitution swaps
        // the two at the line: those are put in place on purpose.
        const lineUp = m.phase === 'goal' || m.phase === 'halftime' || m.scene?.kind === 'sub';
        step(m, []);
        if (m.events.some((e) => e.type === 'out')) restarts += 1;
        if (!lineUp && m.scene?.kind !== 'sub')
          m.players.forEach((p, i) => {
            // A fouled player goes down a step on (scenes.ts).
            if (p.off || before[i].off || p.action === 'down') return;
            expect(Math.hypot(p.x - before[i].x, p.z - before[i].z)).toBeLessThan(0.75);
          });
      }
    });
    expect(restarts).toBeGreaterThan(9);
  });

  it('gives the same match for the same seed and inputs', () => {
    const a = play(createMatch(setup(42)), 4000);
    const b = play(createMatch(setup(42)), 4000);
    expect(fingerprint(a)).toBe(fingerprint(b));
    const c = play(createMatch(setup(43)), 4000);
    expect(fingerprint(c)).not.toBe(fingerprint(a));
  });

  it('a state copy steps on exactly like the original (rollback)', () => {
    const m = play(createMatch(setup(5)), 1500);
    const copy = structuredClone(m);
    play(m, 1500);
    play(copy, 1500);
    expect(fingerprint(copy)).toBe(fingerprint(m));
  });

  it('keeps the ball near the pitch and scores goals over many matches', () => {
    let goals = 0;
    let restarts = 0;
    for (let seed = 1; seed <= 10; seed += 1) {
      const m = createMatch(setup(seed));
      while (m.phase !== 'over') {
        step(m, [NO_INPUT, NO_INPUT]);
        restarts += m.events.filter((e) => e.type === 'out').length;
        expect(Math.abs(m.ball.x)).toBeLessThan(HALF_LENGTH + 6);
        expect(Math.abs(m.ball.z)).toBeLessThan(HALF_WIDTH + 6);
      }
      goals += m.score[0] + m.score[1];
    }
    // Ten short matches: some goals, but not a shooting gallery.
    expect(goals).toBeGreaterThan(3);
    expect(goals).toBeLessThan(60);
    expect(restarts).toBeGreaterThan(20);
  });

  it('keeps a kick-off button pressed before the ball is ready', () => {
    const m = createMatch(setup(11, { slots: [0] }));
    step(m, [{ ...NO_INPUT, pass: true }, NO_INPUT]);
    play(m, 90);
    expect(m.phase).toBe('play');
  });

  it('keeps the other team out of the centre circle until the kick-off', () => {
    const outside = (m: MatchState) => {
      const r = m.restart;
      if (m.phase !== 'restart' || r?.kind !== 'kickoff') return;
      m.players.forEach((p, i) => {
        if (p.off || i === r.taker) return;
        if (p.side !== r.side)
          expect(Math.hypot(p.x - r.x, p.z - r.z)).toBeGreaterThanOrEqual(CIRCLE_RADIUS);
        // Everyone in their own half (the kicking side's 10 stands beside the ball).
        if (p.side === r.side && p.num === 10) return;
        const f = (p.side === 0 ? 1 : -1) * (m.half === 1 ? 1 : -1);
        expect(p.x * f).toBeLessThanOrEqual(0);
      });
    };
    // The CPU against the CPU: through every kick-off of whole matches, nobody walks in, and the
    // CPU's players wait where they were put.
    [3, 8].forEach((seed) => {
      const m = createMatch(setup(seed));
      let waited = 0;
      while (m.phase !== 'over') {
        const before = m.players.map((p) => [p.x, p.z]);
        const waiting = m.phase === 'restart' && m.restart?.kind === 'kickoff' && !m.scene;
        step(m, []);
        outside(m);
        if (waiting && m.phase === 'restart') {
          waited += 1;
          m.players.forEach((p, i) => {
            if (p.off || i === m.restart?.taker) return;
            expect(Math.hypot(p.x - before[i][0], p.z - before[i][1])).toBeLessThan(0.05);
          });
        }
      }
      expect(waited).toBeGreaterThan(100);
    });
    // A person on the side waiting runs straight at the ball: stopped at the circle.
    const m = createMatch(setup(5, { slots: [1] }));
    const me = m.people[0].control;
    for (let t = 0; t < 60 && m.phase === 'restart'; t += 1) {
      const p = m.players[me];
      const d = Math.hypot(p.x, p.z) || 1;
      step(m, [
        {
          ...NO_INPUT,
          mx: Math.round((-p.x / d) * 100),
          mz: Math.round((-p.z / d) * 100),
          sprint: true,
        },
      ]);
      outside(m);
    }
    expect(Math.hypot(m.players[me].x, m.players[me].z)).toBeLessThan(CIRCLE_RADIUS + 1.5);
  });

  it('lets a person run with the ball and shoot', () => {
    let shots = 0;
    // A runner this simple gets near the goal in about one minute of play in three.
    const run = (s: MatchState): Input => {
      const p = s.players[s.people[0].control];
      const mine = s.ball.owner === s.people[0].control;
      const toGoal = HALF_LENGTH - p.x;
      // Run at goal with the ball, shoot when near; chase it otherwise.
      if (mine && toGoal < 20) {
        shots += s.tick % 30 === 0 ? 1 : 0;
        return { ...NO_INPUT, shoot: s.tick % 30 < 20 };
      }
      const tx = mine ? HALF_LENGTH : s.ball.x;
      const tz = mine ? 0 : s.ball.z;
      const l = Math.hypot(tx - p.x, tz - p.z) || 1;
      return {
        ...NO_INPUT,
        mx: Math.round(((tx - p.x) / l) * 100),
        mz: Math.round(((tz - p.z) / l) * 100),
        sprint: true,
        through: s.ball.owner >= 0 && s.players[s.ball.owner].side === 1 && s.tick % 20 === 0,
      };
    };
    [1, 2, 3, 4, 5, 6, 7, 8].forEach((seed) => {
      const m = createMatch(setup(seed, { slots: [0] }));
      // Wait for the kick-off, then pass to start play.
      play(m, 80);
      step(m, [{ ...NO_INPUT, pass: true }, NO_INPUT]);
      expect(m.phase).toBe('play');
      play(m, 3000, run);
    });
    expect(shots).toBeGreaterThan(0);
  });
});

describe('football teams', () => {
  it('has unique ids and the 20 Série A clubs', () => {
    expect(new Set(TEAMS.map((t) => t.id)).size).toBe(TEAMS.length);
    expect(TEAMS.filter((t) => t.league === 'br')).toHaveLength(20);
  });

  it('changes the visitors kit when the shirts clash', () => {
    const [, away] = matchKits(teamById('santos'), teamById('corinthians'));
    expect(away.shirt).not.toBe(teamById('corinthians').home.shirt);
    const kits = matchKits(teamById('flamengo'), teamById('palmeiras'));
    expect(keeperKit(kits, 0).shirt).not.toBe(keeperKit(kits, 1).shirt);
  });
});
