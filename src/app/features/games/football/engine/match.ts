/* eslint-disable no-param-reassign */
import { datan2, dcos, dsin } from '../../horde/engine/dmath';
import {
  attackDir,
  clamp,
  dist,
  faceVector,
  goalX,
  inOwnBox,
  keeperOf,
  len,
  loft,
  loftTo,
  ownGoalX,
  passTo,
  pickReceiver,
  rand,
  release,
  shoot,
  teammates,
} from './actions';
import { Move, chaserOf, cpuTackle, offBall, press, toward } from './ai';
import { cpuCarrier } from './attack';
import { atHand, giveRoom, goesForFeet, inHands, keeper, save, takesFromFeet } from './keeper';
import { fly, landing } from './flight';
import {
  ACCEL,
  BALL_RADIUS,
  BOX_DEPTH,
  BENCH,
  BOX_HALF_WIDTH,
  CHARGE_FULL,
  CHARGE_MAX,
  CIRCLE_RADIUS,
  CPU,
  KICKOFF_CLEAR,
  DIVE_REACH,
  DIVE_STICK,
  DIVE_TICKS,
  DRIBBLE_GAP,
  DT,
  FALL_TICKS,
  FIRST_TOUCH_TURN,
  FORMATION,
  FREEKICK_RANGE,
  GOAL_DEPTH,
  GOAL_HALF_WIDTH,
  GOAL_HEIGHT,
  GOAL_WAIT,
  HALFTIME_WAIT,
  HALF_LENGTH,
  HALF_SECONDS,
  HALF_WIDTH,
  HEAD_MAX,
  HEAD_MIN,
  INCOMING,
  JOG,
  KEEPER_MAX_HOLD,
  KEEPER,
  KEEPER_REACH,
  LINE_STEP,
  MATCH_SECONDS,
  PENALTY_SPOT,
  POST_RADIUS,
  SHOT_DEAD,
  TOUCH_KEPT_IN,
  QUEUE_TICKS,
  REACH,
  RECEIVE_COME,
  RECEIVE_FREE,
  RECEIVE_RUN,
  RECEIVE_SIDE,
  RECEIVE_WINDOW,
  RECEIVE_HARD,
  RECEIVE_REACH,
  RESTART_PATIENCE,
  TAKER_NEAR,
  TAKER_RUN,
  RESTART_WAIT,
  ROLL_FIXED,
  ROLL_PER_SPEED,
  SHOOTOUT_KICK_MAX,
  SHOOTOUT_START,
  SHOOTOUT_WAIT,
  SLIDE_SPEED,
  SLIDE_TICKS,
  SPRINT,
  STUMBLE_TICKS,
  TACKLE_RANGE,
  THROW_TICKS,
  TICK_RATE,
  TURN_RATE,
  TURN_RATE_BALL,
  WALK,
  WALL_DISTANCE,
  WITH_BALL,
} from './data';
import {
  FoulKind,
  RestartFor,
  foul,
  judgeSlide,
  judgeStand,
  moveOfficials,
  newOfficials,
  touch,
} from './referee';
import { noteHighlight, noteIncident, replayDue, stepReplay } from './replay';
import { applyOrders, stepVar, varWindow } from './var';
import {
  fullTime,
  moveOffPitch,
  sceneHolds,
  sceneMove,
  seatSpot,
  signalRestart,
  startGoal,
  stepScene,
  subFromInput,
} from './scenes';
import {
  nextTaker,
  nextTurn,
  shootoutWinner,
  shootoutSpot,
  takerOrder,
  waitingSpot,
} from './shootout';
import { teamById } from './teams';
import {
  Ball,
  Going,
  Restart,
  Input,
  MatchSetup,
  MatchState,
  NO_INPUT,
  Order,
  Person,
  Player,
  RestartKind,
  Side,
} from './types';

// The rules of a match. `step` moves everything one tick (1/60 s) with one input per person
// (setup.slots) and is the only thing that changes a MatchState. It is deterministic: the
// same setup and the same inputs always give the same match, which online play relies on.
//
// Each person controls one player at a time; the rest of their team, and any side nobody
// plays, is the CPU. Fouls, cards and offside are judged in referee.ts; what everyone acts out
// while play is stopped (and substitutions) is scenes.ts.

const PITCH_MARGIN = 4;

const newPlayer = (
  m: { rng: number },
  side: Side,
  slot: { num: number; role: Player['role']; x: number; z: number },
  rating: number,
  look: number
): Player => {
  const base = (rating - 55) / 40;
  // Every player is a little different from the team's level, from the match's seed.
  const spread = (k: number) => clamp(base + (((look * 7919 + k) % 100) / 100 - 0.5) * 0.16, 0, 1);
  return {
    side,
    num: slot.num,
    role: slot.role,
    homeX: slot.x,
    homeZ: slot.z,
    x: 0,
    z: 0,
    vx: 0,
    vz: 0,
    face: side === 0 ? 0 : Math.PI,
    action: 'none',
    busy: 0,
    actX: 0,
    actZ: 0,
    noTouch: 0,
    pace: spread(1),
    skill: spread(2),
    look: (look + m.rng) % 997,
    yellow: 0,
    off: false,
    out: undefined,
    seat: -1,
  };
};

const newBall = (): Ball => ({
  x: 0,
  y: BALL_RADIUS,
  z: 0,
  vx: 0,
  vy: 0,
  vz: 0,
  owner: -1,
  lastSide: 0,
  lastPlayer: -1,
  shot: false,
  struck: 0,
  target: -1,
  held: 0,
  credit: -1,
  from: -1,
  offside: [],
});

const newPerson = (control: number): Person => ({
  control,
  charge: 0,
  chargeKind: undefined,
  prev: NO_INPUT,
  queued: undefined,
  preview: -1,
});

export const sideHasPeople = (m: MatchState, side: Side): boolean => m.setup.slots.includes(side);

// For each player, the person (slot) controlling them, or -1.
const controllers = (m: MatchState): number[] => {
  const by = m.players.map(() => -1);
  m.people.forEach((person, s) => {
    by[person.control] = s;
  });
  return by;
};

const slotsOf = (m: MatchState, side: Side): number[] =>
  m.setup.slots.flatMap((s, k) => (s === side ? [k] : []));

// The person of `side` whose player is nearest to (x, z).
const nearestSlot = (m: MatchState, side: Side, x: number, z: number): number => {
  let best = -1;
  let bestD = Infinity;
  slotsOf(m, side).forEach((s) => {
    const d = dist(m.players[m.people[s].control], { x, z });
    if (d < bestD) {
      bestD = d;
      best = s;
    }
  });
  return best;
};

// Gives player i to person s; whoever had i takes s's old player.
const giveControl = (m: MatchState, s: number, i: number) => {
  const other = m.people.findIndex((p, k) => k !== s && p.control === i);
  if (other >= 0) m.people[other].control = m.people[s].control;
  m.people[s].control = i;
};

// Pushes players of `side` out of a circle around (x, z), but those already on their way out.
const clearCircle = (
  m: MatchState,
  side: Side,
  x: number,
  z: number,
  r: number,
  going: Going[] = []
) => {
  m.players.forEach((p, i) => {
    if (p.side !== side || p.off || going.some((g) => g.i === i)) return;
    const d = len(p.x - x, p.z - z);
    if (d >= r) return;
    const k = d > 0.01 ? r / d : 1;
    p.x = x + (p.x - x) * k + (d > 0.01 ? 0 : r);
    p.z = z + (p.z - z) * k;
  });
};

// Until the kick-off is taken, the other team stays outside the centre circle and both teams in
// their own half (a step pushed back, not a jump: they are stopped at the line, as people
// keep to it). The taker, and the kicking side's 10 beside them, are the exceptions.
const keepKickoffShape = (m: MatchState, r: Restart) => {
  m.players.forEach((p, i) => {
    if (p.off || i === r.taker) return;
    if (p.side !== r.side) {
      const d = len(p.x - r.x, p.z - r.z);
      if (d < KICKOFF_CLEAR) {
        const ux = d > 0.01 ? (p.x - r.x) / d : -attackDir(m, p.side);
        const uz = d > 0.01 ? (p.z - r.z) / d : 0;
        p.x = r.x + ux * KICKOFF_CLEAR;
        p.z = r.z + uz * KICKOFF_CLEAR;
        const inward = -(p.vx * ux + p.vz * uz);
        if (inward > 0) {
          p.vx += inward * ux;
          p.vz += inward * uz;
        }
      }
    }
    if (p.side === r.side && p.num === 10) return;
    const f = attackDir(m, p.side);
    if (p.x * f > -0.3) {
      p.x = -0.3 * f;
      if (p.vx * f > 0) p.vx = 0;
    }
  });
};

// A player reaches their place for a restart: the taker stands behind the ball facing where it
// goes (with it in the hands for a throw-in), the others face the play.
const putInPlace = (m: MatchState, g: Going, kind: RestartKind, taker: boolean) => {
  Object.assign(m.players[g.i], { x: g.x, z: g.z, vx: 0, vz: 0, face: g.face });
  if (!taker) return;
  Object.assign(m.players[g.i], { action: 'none', busy: 0 });
  if (kind === 'throw') m.ball.y = 1.9;
};

// Players on the way to their places run there (nobody is put there in one tick: it looked
// like a teleport), and are put on the spot once close, or after TAKER_RUN ticks if something
// kept them away. A scene holding the restart (the card, the player down) doesn't count.
const goToPlaces = (m: MatchState) => {
  const r = m.restart;
  if (!r?.going) return;
  if (!sceneHolds(m)) r.left = (r.left ?? TAKER_RUN) - 1;
  r.going = r.going.filter((g) => {
    const p = m.players[g.i];
    // Sent off on the way (the offender of the foul itself): out of it, left where they are.
    if (p.off) return false;
    const there = len(p.x - g.x, p.z - g.z) < 0.45 || (r.left ?? 0) <= 0;
    if (there) putInPlace(m, g, r.kind, g.i === r.taker);
    return !there;
  });
  if (r.going.length === 0) {
    r.going = undefined;
    r.left = undefined;
  }
};

const goingOf = (m: MatchState, i: number): Going | undefined =>
  m.phase === 'restart' ? m.restart?.going?.find((g) => g.i === i) : undefined;

// A restart: the ball on its spot, the taker beside it and everyone else sent toward their
// places. Kick-offs put both teams back in their halves; free kicks push the other team back
// 9.15 m and, near goal, build a wall; penalties clear the box.
// A shootout kick is over: scored or not, the next side's turn after a pause (or the end, once
// one side has won). The keepers change places in the pause, since attackDir follows `turn`.
const endKick = (m: MatchState, scored: boolean) => {
  const so = m.shootout;
  if (!so) return;
  so.kicks[so.turn].push(scored);
  so.last = so.turn;
  m.events.push({ type: 'shootout', side: so.turn, scored });
  so.winner = shootoutWinner(so.kicks);
  so.turn = nextTurn(so);
  m.penalty = undefined;
  m.restart = undefined;
  m.call = undefined;
  m.ball.owner = -1;
  m.ball.shot = false;
  m.ball.target = -1;
  m.phase = 'shootout';
  m.wait = SHOOTOUT_WAIT;
};

// In a shootout only its own penalties are restarts: a ball gone out ends the kick, missed.
// `chosen` is the shootout's taker.
const setRestart = (
  m: MatchState,
  kind: RestartKind,
  side: Side,
  x: number,
  z: number,
  chosen?: number
) => {
  const { ball } = m;
  if (m.shootout && kind !== 'penalty') {
    endKick(m, false);
    return;
  }
  const f = attackDir(m, side);
  let bx = x;
  if (kind === 'penalty') bx = goalX(m, side) - f * PENALTY_SPOT;
  Object.assign(ball, newBall(), { x: bx, z: kind === 'penalty' ? 0 : z, lastSide: side });
  let taker: number;
  if (kind === 'kickoff') {
    m.players.forEach((p) => {
      if (p.off) return;
      const pf = attackDir(m, p.side);
      let px = Math.min(p.homeX * 0.92 - 1, -1);
      const pz = p.homeZ;
      // The other team stays outside the centre circle.
      if (p.side !== side && len(px, pz) < CIRCLE_RADIUS + 0.5) px = -(CIRCLE_RADIUS + 1);
      Object.assign(p, { x: px * pf, z: pz, vx: 0, vz: 0, face: pf > 0 ? 0 : Math.PI });
      Object.assign(p, { action: 'none', busy: 0, noTouch: 0 });
      if (p.side === side && p.num === 10) Object.assign(p, { x: -3 * f, z: -4 });
    });
    const nine = teammates(m, side).find((i) => m.players[i].num === 9);
    taker = nine ?? teammates(m, side).filter((i) => m.players[i].role !== 'gk')[0];
  } else if (kind === 'goalkick') {
    taker = keeperOf(m, side);
  } else if (kind === 'penalty') {
    taker =
      chosen ??
      teammates(m, side)
        .filter((i) => m.players[i].role !== 'gk')
        .reduce((a, b) => (m.players[a].skill >= m.players[b].skill ? a : b));
  } else {
    // Not someone lying hurt (a foul's victim), unless nobody else can.
    const outfield = teammates(m, side).filter((i) => m.players[i].role !== 'gk');
    const standing = outfield.filter((i) => m.players[i].action !== 'down');
    taker = (standing.length ? standing : outfield).reduce((a, b) =>
      dist(m.players[a], ball) <= dist(m.players[b], ball) ? a : b
    );
  }
  // The taker stands behind the ball, facing into the pitch (or at goal).
  let a: number;
  if (kind === 'throw') a = datan2(-Math.sign(z), 0);
  else if (kind === 'corner') a = datan2(-Math.sign(z) * 0.6, -Math.sign(bx) || f);
  else if (kind === 'freekick' || kind === 'penalty') a = datan2(-ball.z, goalX(m, side) - ball.x);
  else a = datan2(0, f);
  // Only the kick-off puts everyone in place at once; anyone else further than TAKER_NEAR
  // from their place runs there.
  const going: Going[] = [];
  const sendTo = (i: number, px: number, pz: number, face: number) => {
    const p = m.players[i];
    const g = { i, x: px, z: pz, face };
    if (len(p.x - px, p.z - pz) > TAKER_NEAR) going.push(g);
    else putInPlace(m, g, kind, i === taker);
  };
  const spotX = ball.x - dcos(a) * 0.6;
  const spotZ = ball.z - dsin(a) * 0.6;
  if (kind === 'kickoff') putInPlace(m, { i: taker, x: spotX, z: spotZ, face: a }, kind, true);
  else sendTo(taker, spotX, spotZ, a);

  const other = (1 - side) as Side;
  const wallers: number[] = [];
  if (kind === 'freekick' && len(goalX(m, side) - ball.x, ball.z) < FREEKICK_RANGE) {
    // A wall of three on the line from the ball to the goal.
    const gx = goalX(m, side);
    const d = len(gx - ball.x, -ball.z) || 1;
    const ux = (gx - ball.x) / d;
    const uz = -ball.z / d;
    teammates(m, other)
      .filter((i) => m.players[i].role !== 'gk')
      .sort((i, j) => dist(m.players[i], ball) - dist(m.players[j], ball))
      .slice(0, 3)
      .forEach((i, k) => {
        wallers.push(i);
        sendTo(
          i,
          ball.x + ux * WALL_DISTANCE - uz * (k - 1) * 0.75,
          ball.z + uz * WALL_DISTANCE + ux * (k - 1) * 0.75,
          a + Math.PI
        );
      });
  }
  if (kind === 'freekick' || kind === 'corner') {
    // The rest of the other team back to 9.15 m from the ball.
    m.players.forEach((p, i) => {
      if (p.side !== other || p.off || wallers.includes(i)) return;
      const d = len(p.x - ball.x, p.z - ball.z);
      if (d >= WALL_DISTANCE) return;
      const k = d > 0.01 ? WALL_DISTANCE / d : 1;
      const px = ball.x + (p.x - ball.x) * k + (d > 0.01 ? 0 : WALL_DISTANCE);
      const pz = ball.z + (p.z - ball.z) * k;
      sendTo(i, px, pz, datan2(ball.z - pz, ball.x - px));
    });
  }
  if (kind === 'penalty') {
    // Everyone but the taker and the keeper out of the box, behind the ball.
    const gx = goalX(m, side);
    m.players.forEach((p, i) => {
      if (p.off || i === taker) return;
      if (p.role === 'gk' && p.side === other) {
        sendTo(i, gx - f * 0.3, 0, a + Math.PI);
        return;
      }
      if (Math.abs(p.x - gx) < BOX_DEPTH + 1 && Math.abs(p.z) < BOX_HALF_WIDTH + 1)
        sendTo(i, gx - f * (BOX_DEPTH + 2), p.z, p.face);
    });
  }
  m.restart = { kind, side, x: ball.x, z: ball.z, taker };
  m.penalty = kind === 'penalty' ? { keeper: keeperOf(m, other), taker, struck: -1 } : undefined;
  if (going.length) Object.assign(m.restart, { going, left: TAKER_RUN });
  m.phase = 'restart';
  m.wait = RESTART_WAIT[kind];
  m.people.forEach((person) => {
    person.charge = 0;
    person.chargeKind = undefined;
    person.queued = undefined;
  });
  m.events.push({ type: 'out', kind });
  signalRestart(m, kind, side, x, z);
};

// The referee's restarts. The decision's scene (scenes.ts) holds them while it plays.
const restartFor: RestartFor = (m, kind, side, x, z) => setRestart(m, kind, side, x, z);

// Which players people start on: the forwards first, then midfield.
const START_ORDER = [9, 10, 8, 7, 11, 5, 6, 2, 3, 4];

export const createMatch = (setup: MatchSetup): MatchState => {
  const m: MatchState = {
    setup,
    rng: Math.abs(Math.floor(setup.seed)) % 4294967296,
    tick: 0,
    clock: 0,
    half: 1,
    score: [0, 0],
    phase: 'restart',
    wait: 0,
    restart: undefined,
    call: undefined,
    players: [],
    officials: newOfficials(),
    ball: newBall(),
    people: [],
    think: [0, 0],
    aim: [0, Math.PI],
    scorers: [],
    cards: [],
    scene: undefined,
    subQueue: [],
    subs: [],
    highlight: undefined,
    replay: undefined,
    replayEnd: 0,
    varIncident: undefined,
    varReview: undefined,
    varLog: [],
    penalty: undefined,
    shootout: undefined,
    events: [],
  };
  ([0, 1] as Side[]).forEach((side) => {
    const team = teamById(setup.teams[side]);
    FORMATION.forEach((slot, k) =>
      m.players.push(newPlayer(m, side, slot, team.rating, k * 31 + side * 500))
    );
  });
  // The benches come after the 22, so a player's index on the pitch never changes. Each
  // substitute sits in their seat, a little below the team's level.
  ([0, 1] as Side[]).forEach((side) => {
    const team = teamById(setup.teams[side]);
    BENCH.forEach((slot, k) => {
      const p = newPlayer(
        m,
        side,
        { ...slot, x: -40, z: 0 },
        team.rating - 3,
        k * 37 + side * 700 + 11
      );
      Object.assign(p, seatSpot(side, k), { off: true, out: 'bench', seat: k, action: 'sit' });
      p.face = Math.PI / 2;
      m.players.push(p);
    });
  });
  const taken: [number, number] = [0, 0];
  m.people = setup.slots.map((side) => {
    const num = START_ORDER[taken[side] % START_ORDER.length];
    taken[side] += 1;
    return newPerson(m.players.findIndex((p) => p.side === side && p.num === num));
  });
  setRestart(m, 'kickoff', 0, 0, 0);
  m.events = [{ type: 'whistle', kind: 'start' }];
  return m;
};

// What a person's input holds from one tick to the next (`prev`): the stick and buttons, in one
// order, without a substitution, so every copy of a match writes it the same.
const buttons = (i: Input): Input => ({
  mx: i.mx,
  mz: i.mz,
  sprint: i.sprint,
  pass: i.pass,
  shoot: i.shoot,
  through: i.through,
  lob: i.lob,
});

const pressed = (now: Input, before: Input, key: 'pass' | 'shoot' | 'through' | 'lob') =>
  now[key] && !before[key];

// The direction a person points, or undefined when the stick is centred.
const stick = (input: Input): [number, number] | undefined => {
  const l = len(input.mx, input.mz);
  return l < 20 ? undefined : [input.mx / l, input.mz / l];
};

const speedOf = (p: Player, sprint: boolean, withBall: boolean) => {
  const [base, extra] = sprint ? SPRINT : JOG;
  return (base + extra * p.pace) * (withBall ? WITH_BALL : 1);
};

const callFoul = (m: MatchState, offender: number, victim: number, kind: FoulKind) =>
  foul(m, offender, victim, kind, restartFor);

// A standing tackle: wins the ball, or leaves the tackler stumbling (and now and then the
// referee calls it a foul).
const standingTackle = (m: MatchState, i: number, nudge: number, range = 1.5) => {
  const p = m.players[i];
  const { ball } = m;
  if (ball.owner < 0 || p.busy > 0) return;
  const c = m.players[ball.owner];
  if (c.side === p.side || dist(p, c) > range || (c.role === 'gk' && inOwnBox(m, c.side, c.x, c.z)))
    return;
  const chance = clamp(0.5 + (p.skill - c.skill) * 0.5 + nudge, 0.15, 0.85);
  const won = rand(m) < chance;
  m.events.push({ type: 'tackle', player: i, won });
  if (won) {
    const loser = ball.owner;
    ball.owner = -1;
    const [fx, fz] = faceVector(p);
    ball.vx = fx * 3 + p.vx * 0.5;
    ball.vz = fz * 3 + p.vz * 0.5;
    ball.lastSide = p.side;
    ball.lastPlayer = i;
    ball.struck = m.tick;
    ball.offside = [];
    m.players[loser].noTouch = 30;
    return;
  }
  p.busy = STUMBLE_TICKS;
  p.action = 'fall';
  p.noTouch = 30;
  const kind = dist(p, c) < 1.2 ? judgeStand(m) : undefined;
  if (kind) callFoul(m, i, ball.owner, kind);
};

const startSlide = (m: MatchState, i: number, dx: number, dz: number) => {
  const p = m.players[i];
  if (p.busy > 0) return;
  const l = len(dx, dz) || 1;
  p.action = 'slide';
  p.busy = SLIDE_TICKS;
  p.actX = dx / l;
  p.actZ = dz / l;
  p.face = datan2(p.actZ, p.actX);
};

// What a person's buttons do this tick. With the ball (or with it on its way: a first-time pass
// or shot), pass and through ball are played on the press, shoot and lob charge while held and
// go on release. Without it, pass switches player, shoot slides in and through tackles (holding
// it presses, in step).
const personActs = (m: MatchState, s: number, input: Input, taken: number[]): void => {
  const person = m.people[s];
  const side = m.setup.slots[s];
  const before = person.prev;
  const i = person.control;
  const p = m.players[i];
  const { ball } = m;
  const dir = stick(input);
  const [dx, dz] = dir ?? faceVector(p);
  const mine = ball.owner === i;
  const incoming = ball.owner < 0 && (ball.target === i || dist(p, ball) < INCOMING);
  person.preview = -1;

  if ((mine || incoming) && p.busy === 0) {
    const aim = { mx: input.mx, mz: input.mz, until: m.tick + QUEUE_TICKS };
    if (pressed(input, before, 'pass')) person.queued = { key: 'pass', ...aim };
    else if (pressed(input, before, 'through')) person.queued = { key: 'through', ...aim };
    (['shoot', 'lob'] as const).forEach((key) => {
      if (person.charge === 0 && pressed(input, before, key)) {
        person.charge = 1;
        person.chargeKind = key;
      }
    });
    const kind = person.chargeKind;
    if (kind && input[kind] && person.charge < CHARGE_MAX) person.charge += 1;
    if (!mine) return;

    const { queued } = person;
    person.queued = undefined;
    if (queued && queued.until >= m.tick) {
      person.charge = 0;
      person.chargeKind = undefined;
      const through = queued.key === 'through';
      const [qx, qz] = dir ?? stick({ ...input, mx: queued.mx, mz: queued.mz }) ?? [dx, dz];
      const j = pickReceiver(m, i, qx, qz, through ? 50 : 45);
      const speed = through ? 17 : 13;
      if (j >= 0) passTo(m, i, j, through ? 7 : 0);
      else release(m, i, qx * speed, 0.3, qz * speed);
      return;
    }
    if (kind && (!input[kind] || person.charge >= CHARGE_MAX)) {
      const power = Math.min(1, person.charge / CHARGE_FULL);
      if (kind === 'shoot') {
        // The stick's part across the pitch picks the spot between the posts.
        shoot(m, i, dir ? clamp(dir[1] * 1.2, -1, 1) : (rand(m) - 0.5) * 0.8, power);
      } else {
        const j = pickReceiver(m, i, dx, dz, 60);
        if (j >= 0) loftTo(m, i, m.players[j].x, m.players[j].z, j);
        else loft(m, i, datan2(dz, dx), 18 + power * 30);
      }
      person.charge = 0;
      person.chargeKind = undefined;
      return;
    }
    // A keeper can't hold the ball for ever: it goes long.
    if (p.role === 'gk' && ball.held > KEEPER_MAX_HOLD) {
      loft(m, i, datan2(0, attackDir(m, side)), 40);
      return;
    }
    person.preview = pickReceiver(m, i, dx, dz);
    return;
  }

  person.charge = 0;
  person.chargeKind = undefined;
  person.queued = undefined;
  if (ball.owner >= 0 && m.players[ball.owner].side === side) return;

  if (pressed(input, before, 'pass')) {
    // The nearest teammate to the ball nobody else is playing.
    const next = chaserOf(m, side, [i, ...taken]);
    if (next >= 0) person.control = next;
  } else if (pressed(input, before, 'shoot')) {
    startSlide(m, i, dx, dz);
  } else if (pressed(input, before, 'through')) {
    standingTackle(m, i, 0, TACKLE_RANGE);
  }
};

// Free kicks and penalties: does the CPU (or a person who didn't choose) shoot from here.
const shootingRange = (m: MatchState, side: Side, x: number, z: number) =>
  len(goalX(m, side) - x, z) < FREEKICK_RANGE && Math.abs(z) < 22;

// A keeper on the line diving to one side (-1 or 1 in z) for a penalty.
const diveKeeper = (m: MatchState, i: number, way: number) => {
  const k = m.players[i];
  if (way === 0 || k.busy > 0) return;
  k.action = 'dive';
  k.busy = DIVE_TICKS;
  k.actX = 0;
  k.actZ = way;
  k.vx = 0;
  k.vz = way * 6.5;
};

// The keeper picks a side as a penalty is struck: the CPU's at random (left, the middle or
// right), a person's the way their stick points then (or the middle, to stay up and react).
const keeperGuess = (m: MatchState, i: number, input: Input | undefined) => {
  if (input) {
    const dir = stick(input);
    if (dir && Math.abs(dir[1]) > DIVE_STICK) diveKeeper(m, i, Math.sign(dir[1]));
    return;
  }
  const r = rand(m);
  if (r < 0.4) diveKeeper(m, i, -1);
  else if (r < 0.8) diveKeeper(m, i, 1);
};

// A person playing the keeper facing a penalty: before the kick the stick steps along the
// line, and shoot or pass dives at once toward where it points (guessing early, which the
// taker can see). After the kick a press still dives, late. The keeper faces the ball.
const keeperDuel = (m: MatchState, s: number, input: Input, i: number): Move => {
  const p = m.players[i];
  const still = { x: 0, z: 0, sprint: false };
  const dir = stick(input);
  const before = m.people[s].prev;
  if (pressed(input, before, 'shoot') || pressed(input, before, 'pass')) {
    diveKeeper(m, i, dir && Math.abs(dir[1]) > DIVE_STICK ? Math.sign(dir[1]) : 0);
    if (p.busy > 0) return still;
  }
  if (m.phase !== 'restart') return still;
  const lineX = ownGoalX(m, p.side) + attackDir(m, p.side) * 0.3;
  const way = dir && Math.abs(dir[1]) > DIVE_STICK ? Math.sign(dir[1]) : 0;
  const tz = clamp(p.z + way, -(GOAL_HALF_WIDTH - 1), GOAL_HALF_WIDTH - 1);
  return {
    x: clamp(lineX - p.x, -1, 1) * LINE_STEP,
    z: clamp(tz - p.z, -1, 1) * LINE_STEP,
    sprint: false,
  };
};

// Taking a restart: the person picks pass, lob, a cross, or (free kick, penalty) holds shoot
// for a shot; the CPU picks after the wait. The ball goes in and play is back on.
const takeRestart = (m: MatchState, inputs: Input[], by: number[]) => {
  const r = m.restart;
  if (!r || r.going) return;
  const i = r.taker;
  const p = m.players[i];
  const s = by[i];
  const f = attackDir(m, r.side);
  const shotKind = r.kind === 'freekick' || r.kind === 'penalty';
  let go: 'pass' | 'lob' | 'cross' | 'shot' | undefined;
  let power = 0.7;
  let aim = (rand(m) < 0.5 ? -1 : 1) * (0.5 + rand(m) * 0.45);
  if (s >= 0) {
    const person = m.people[s];
    const input = inputs[s] ?? NO_INPUT;
    const before = person.prev;
    const dir = stick(input);
    if (dir && r.kind !== 'penalty') p.face = datan2(dir[1], dir[0]);
    if (pressed(input, before, 'pass') || pressed(input, before, 'through')) r.queued = 'pass';
    else if (pressed(input, before, 'lob')) r.queued = 'lob';
    else if (pressed(input, before, 'shoot')) {
      if (shotKind) {
        person.charge = 1;
        person.chargeKind = 'shoot';
      } else r.queued = r.kind === 'corner' ? 'cross' : 'lob';
    }
    if (person.chargeKind === 'shoot') {
      if (input.shoot && person.charge < CHARGE_MAX) person.charge += 1;
      else r.queued = 'shot';
    }
    if (m.wait > 0 || sceneHolds(m)) return;
    go = r.queued;
    if (go === 'shot') {
      power = Math.min(1, person.charge / CHARGE_FULL);
      aim = dir ? clamp(dir[1] * 1.2, -1, 1) : (rand(m) - 0.5) * 0.6;
      person.charge = 0;
      person.chargeKind = undefined;
    }
    if (!go && m.wait < -RESTART_PATIENCE) {
      if (r.kind === 'penalty') go = 'shot';
      else go = r.kind === 'corner' ? 'cross' : 'pass';
    }
  } else {
    if (m.wait > 0 || sceneHolds(m)) return;
    go = 'pass';
    if (r.kind === 'corner') go = 'cross';
    else if (r.kind === 'goalkick') go = 'lob';
    else if (r.kind === 'penalty') go = 'shot';
    else if (r.kind === 'freekick' && shootingRange(m, r.side, r.x, r.z)) go = 'shot';
    if (r.kind === 'throw' && rand(m) < 0.3) go = 'lob';
    power = 0.55 + rand(m) * 0.3;
  }
  if (!go) return;

  const anim = r.kind === 'throw' ? 'throw' : 'kick';
  const busy = r.kind === 'throw' ? THROW_TICKS : undefined;
  const [fx, fz] = faceVector(p);
  m.ball.owner = -1;
  if (m.shootout && go !== 'shot') {
    // No passing it in a shootout: whatever was pressed is the shot.
    go = 'shot';
    aim = (rand(m) - 0.5) * 0.8;
  }
  if (m.penalty) m.penalty.struck = m.tick;
  if (go === 'shot') {
    if (r.kind === 'penalty') {
      const k = keeperOf(m, (1 - r.side) as Side);
      keeperGuess(m, k, by[k] >= 0 ? inputs[by[k]] ?? NO_INPUT : undefined);
    }
    shoot(m, i, aim, power);
  } else if (go === 'cross') {
    const gx = goalX(m, r.side);
    const tx = gx - f * (7 + rand(m) * 6);
    const tz = (rand(m) - 0.5) * 12;
    loftTo(m, i, tx, tz);
  } else {
    let j = s >= 0 ? pickReceiver(m, i, fx, fz, r.kind === 'throw' ? 25 : 60) : -1;
    if (j < 0) {
      const options = teammates(m, r.side).filter((k) => {
        const q = m.players[k];
        const d = dist(q, p);
        if (k === i || q.role === 'gk' || d < 4) return false;
        if (r.kind === 'throw') return d < 22;
        if (r.kind === 'kickoff') return d < 16;
        return go === 'lob' ? d > 20 : d < 30;
      });
      j = options.length ? options[Math.floor(rand(m) * options.length)] : -1;
    }
    if (j < 0) loft(m, i, datan2(fz, fx), 25);
    else if (go === 'lob' || r.kind === 'throw') {
      const q = m.players[j];
      loftTo(m, i, q.x, q.z, j, 6);
    } else passTo(m, i, j);
  }
  // No offside from a throw-in, a goal kick or a corner.
  if (r.kind === 'throw' || r.kind === 'goalkick' || r.kind === 'corner') m.ball.offside = [];
  m.players[i].action = anim;
  if (busy) m.players[i].busy = busy;
  // A ball thrown or kicked must be touched by someone else first.
  m.players[i].noTouch = 20;
  m.phase = 'play';
  m.restart = undefined;
  m.call = undefined;
  m.events.push({ type: 'whistle', kind: 'restart' });
};

// Full time on a draw, with a shootout to settle it: a coin picks the end and who shoots
// first, everyone walks to the centre circle and the keepers to the goal.
const startShootout = (m: MatchState) => {
  const end = rand(m) < 0.5 ? 1 : -1;
  const first: Side = rand(m) < 0.5 ? 0 : 1;
  m.shootout = {
    end,
    first,
    turn: first,
    kicks: [[], []],
    order: [takerOrder(m, 0), takerOrder(m, 1)],
    winner: undefined,
    last: undefined,
  };
  m.phase = 'shootout';
  m.wait = SHOOTOUT_START;
  m.penalty = undefined;
  m.restart = undefined;
  m.highlight = undefined;
  Object.assign(m.ball, newBall(), { x: shootoutSpot(m.shootout), z: 0 });
};

// Moves a player toward the velocity it wants, turning its body to where it runs.
const movePlayer = (p: Player, want: Move, withBall: boolean) => {
  const speed = want.walk ? WALK : speedOf(p, want.sprint, withBall);
  const tvx = want.x * speed;
  const tvz = want.z * speed;
  const dvx = tvx - p.vx;
  const dvz = tvz - p.vz;
  const dv = len(dvx, dvz);
  const stepSize = ACCEL * DT;
  if (dv <= stepSize) {
    p.vx = tvx;
    p.vz = tvz;
  } else {
    p.vx += (dvx / dv) * stepSize;
    p.vz += (dvz / dv) * stepSize;
  }
  const v = len(p.vx, p.vz);
  if (v > 0.6) {
    const target = datan2(p.vz, p.vx);
    let diff = target - p.face;
    while (diff > Math.PI) diff -= 2 * Math.PI;
    while (diff < -Math.PI) diff += 2 * Math.PI;
    const turn = (withBall ? TURN_RATE_BALL : TURN_RATE) * DT;
    p.face += clamp(diff, -turn, turn);
  }
};

// Turns a standing body toward an angle at the usual turning rate.
const turnTo = (p: Player, face: number) => {
  let diff = face - p.face;
  while (diff > Math.PI) diff -= 2 * Math.PI;
  while (diff < -Math.PI) diff += 2 * Math.PI;
  const turn = TURN_RATE * DT;
  p.face += clamp(diff, -turn, turn);
};

// Bodies busy with a move: slides and dives carry on, the rest slow to a stop.
const moveBusy = (p: Player) => {
  if (p.action === 'slide') {
    const left = p.busy / SLIDE_TICKS;
    const s = SLIDE_SPEED * Math.min(1, left * 1.6);
    p.vx = p.actX * s;
    p.vz = p.actZ * s;
  } else if (p.action === 'dive') {
    // Through the air at the speed it took off with, then a slide to a stop.
    if (p.busy < DIVE_TICKS - KEEPER.flight) {
      p.vx *= 0.84;
      p.vz *= 0.84;
    }
  } else if (p.action === 'kneeslide') {
    // A scorer on the knees glides on.
    p.vx *= 0.965;
    p.vz *= 0.965;
  } else {
    p.vx *= 0.85;
    p.vz *= 0.85;
  }
};

const goalScored = (m: MatchState, scoringSide: Side) => {
  const { ball } = m;
  if (m.shootout) {
    endKick(m, true);
    return;
  }
  let scorer = ball.lastPlayer;
  let own = scorer >= 0 && m.players[scorer].side !== scoringSide;
  // Saved or deflected in: the goal is the kicker's, not an own goal.
  if (own && ball.credit >= 0 && m.players[ball.credit].side === scoringSide) {
    scorer = ball.credit;
    own = false;
  }
  const lastP = scorer >= 0 ? m.players[scorer] : undefined;
  m.score[scoringSide] += 1;
  m.scorers.push({
    side: scoringSide,
    num: lastP?.num ?? 0,
    minute: Math.min(90, Math.floor(m.clock / 60) + 1),
    own,
  });
  m.events.push({ type: 'goal', side: scoringSide, scorer, own });
  noteHighlight(m, 'goal', scorer, ball.x, ball.z);
  noteIncident(m, { kind: 'goal', side: scoringSide, scorer, x: ball.x, z: ball.z });
  m.phase = 'goal';
  m.wait = GOAL_WAIT;
  ball.owner = -1;
  ball.shot = false;
  ball.offside = [];
  startGoal(m, scoringSide, scorer, own);
};

// The whole ball over a line at (ball.x, ball.z): a corner, a goal kick or a throw-in, by who
// touched it last. Returns whether it was out.
const ballOut = (m: MatchState): boolean => {
  const { ball } = m;
  if (Math.abs(ball.x) > HALF_LENGTH + BALL_RADIUS) {
    const end = Math.sign(ball.x);
    // The side defending this end, and whether it touched the ball last.
    const defending: Side = attackDir(m, 0) === end ? 1 : 0;
    const z = Math.sign(ball.z) || 1;
    if (ball.lastSide === defending)
      setRestart(
        m,
        'corner',
        (1 - defending) as Side,
        end * (HALF_LENGTH - 0.3),
        z * (HALF_WIDTH - 0.3)
      );
    else setRestart(m, 'goalkick', defending, end * (HALF_LENGTH - 5.5), z * 4);
    return true;
  }
  if (Math.abs(ball.z) > HALF_WIDTH + BALL_RADIUS) {
    const x = clamp(ball.x, -HALF_LENGTH + 1, HALF_LENGTH - 1);
    setRestart(m, 'throw', (1 - ball.lastSide) as Side, x, Math.sign(ball.z) * HALF_WIDTH);
    return true;
  }
  return false;
};

// The ball with a player: just ahead of the feet, or in a keeper's hands. Carried over a line it
// is a goal or out, like any other. In a keeper's hands, or in the first moments of a touch
// (where it jumps to its place ahead of the feet), it is kept in: nobody chose to take it out.
const carryBall = (m: MatchState) => {
  const { ball } = m;
  const p = m.players[ball.owner];
  const [fx, fz] = faceVector(p);
  const hands = p.role === 'gk' && inOwnBox(m, p.side, p.x, p.z);
  ball.x = p.x + fx * DRIBBLE_GAP;
  ball.z = p.z + fz * DRIBBLE_GAP;
  ball.y = hands ? 1.1 : BALL_RADIUS;
  ball.vx = p.vx;
  ball.vz = p.vz;
  ball.vy = 0;
  ball.held += 1;
  if (m.phase !== 'play') return;
  if (hands || ball.held < TOUCH_KEPT_IN) {
    ball.x = clamp(ball.x, -HALF_LENGTH, HALF_LENGTH);
    ball.z = clamp(ball.z, -HALF_WIDTH, HALF_WIDTH);
    return;
  }
  if (Math.abs(ball.x) > HALF_LENGTH + BALL_RADIUS && Math.abs(ball.z) < GOAL_HALF_WIDTH) {
    // Side 0 attacks +x in the first half.
    goalScored(m, Math.sign(ball.x) === attackDir(m, 0) ? 0 : 1);
    return;
  }
  ballOut(m);
};

// The ball flies, bounces and rolls; at the edges it scores, hits a post or goes out.
const moveBall = (m: MatchState) => {
  const { ball } = m;
  if (ball.owner >= 0) {
    carryBall(m);
    return;
  }
  const px = ball.x;
  fly(ball);
  // A shot that has all but stopped is a loose ball like any other.
  if (ball.shot && ball.y < 0.5 && len(ball.vx, ball.vz) < SHOT_DEAD) ball.shot = false;

  if (m.phase === 'shootout' && Math.abs(ball.x) > HALF_LENGTH) {
    const inNet = Math.abs(ball.z) < GOAL_HALF_WIDTH && ball.y < GOAL_HEIGHT;
    if (!inNet) {
      // A shootout kick gone wide or over stops at the boards behind the goal.
      if (Math.abs(ball.x) > HALF_LENGTH + PITCH_MARGIN) {
        ball.x = Math.sign(ball.x) * (HALF_LENGTH + PITCH_MARGIN);
        ball.vx = 0;
        ball.vz *= 0.5;
      }
      return;
    }
  }
  if (m.phase === 'goal' || m.phase === 'shootout') {
    // Inside the net: it stops the ball.
    const back = HALF_LENGTH + GOAL_DEPTH;
    if (Math.abs(ball.x) > back) {
      ball.x = Math.sign(ball.x) * back;
      ball.vx *= -0.15;
      ball.vz *= 0.4;
    }
    if (Math.abs(ball.x) > HALF_LENGTH && Math.abs(ball.z) > GOAL_HALF_WIDTH) {
      ball.z = Math.sign(ball.z) * GOAL_HALF_WIDTH;
      ball.vz *= -0.2;
    }
    if (Math.abs(ball.x) > HALF_LENGTH && ball.y > GOAL_HEIGHT) {
      ball.y = GOAL_HEIGHT;
      ball.vy = 0;
    }
    return;
  }
  if (m.phase !== 'play') return;

  // Crossing a goal line.
  if (Math.abs(ball.x) >= HALF_LENGTH && Math.abs(px) < HALF_LENGTH) {
    const end = Math.sign(ball.x);
    const az = Math.abs(ball.z);
    const postHit =
      Math.abs(az - GOAL_HALF_WIDTH) < POST_RADIUS + BALL_RADIUS && ball.y < GOAL_HEIGHT + 0.1;
    const barHit = az < GOAL_HALF_WIDTH && Math.abs(ball.y - GOAL_HEIGHT) < BALL_RADIUS + 0.06;
    if (postHit || barHit) {
      m.events.push({ type: 'post' });
      noteHighlight(m, 'chance', ball.credit, ball.x, ball.z);
      ball.x = end * (HALF_LENGTH - 0.05);
      ball.vx = -ball.vx * 0.55;
      if (postHit) ball.vz = -Math.sign(ball.z) * Math.abs(ball.vz * 0.4) + (rand(m) - 0.5) * 3;
      else ball.vy = -Math.abs(ball.vy) * 0.5;
      ball.shot = false;
      ball.struck = m.tick;
      return;
    }
    if (az < GOAL_HALF_WIDTH && ball.y < GOAL_HEIGHT) {
      // Side 0 attacks +x in the first half.
      const scorer: Side = end === attackDir(m, 0) ? 0 : 1;
      goalScored(m, scorer);
      return;
    }
    // A shot just wide or just over.
    if (ball.shot && az < GOAL_HALF_WIDTH + 2.5 && ball.y < GOAL_HEIGHT + 1.5)
      noteHighlight(m, 'chance', ball.credit, ball.x, ball.z);
  }
  ballOut(m);
};

// Someone takes the ball. A person's receiver gets the first touch they steer: the body turns
// part of the way toward where they point, so the ball sits ready to go there. A carrier no
// person plays goes to the person who passed to them, or the nearest one on that side.
const gainBall = (m: MatchState, i: number, inputs: Input[]) => {
  const { ball } = m;
  const p = m.players[i];
  const passer = ball.credit;
  ball.from = passer >= 0 && m.players[passer].side === p.side && passer !== i ? passer : -1;
  ball.owner = i;
  ball.lastSide = p.side;
  ball.lastPlayer = i;
  ball.shot = false;
  ball.target = -1;
  ball.held = 0;
  ball.credit = i;
  ball.vy = 0;
  m.think[p.side] = 0;
  if (!sideHasPeople(m, p.side)) return;
  let s = m.people.findIndex((person) => person.control === i);
  if (s < 0) {
    s = nearestSlot(m, p.side, p.x, p.z);
    if (s >= 0) giveControl(m, s, i);
  }
  const dir = s >= 0 ? stick(inputs[s] ?? NO_INPUT) : undefined;
  if (dir) {
    let diff = datan2(dir[1], dir[0]) - p.face;
    while (diff > Math.PI) diff -= 2 * Math.PI;
    while (diff < -Math.PI) diff += 2 * Math.PI;
    p.face += clamp(diff, -FIRST_TOUCH_TURN, FIRST_TOUCH_TURN);
  }
};

// A sliding player meeting the ball, or the body of the player on it (a slide from behind
// meets the legs first). Returns true when the referee called it a foul.
const slideContact = (m: MatchState, i: number): boolean => {
  const { ball } = m;
  const p = m.players[i];
  if (m.phase !== 'play') return false;
  if (p.off || p.action !== 'slide' || p.busy < 6 || p.busy > SLIDE_TICKS - 3) return false;
  const onCarrier = ball.owner >= 0 && dist(p, m.players[ball.owner]) < 1.0;
  if (ball.y > 0.6 || (dist(p, ball) > 1.2 && !onCarrier)) return false;
  if (ball.owner >= 0) {
    const carrier = ball.owner;
    const c = m.players[carrier];
    if (c.side === p.side) return false;
    const won = rand(m) < clamp(0.72 + (p.skill - c.skill) * 0.4, 0.3, 0.92);
    const offence = judgeSlide(m, i, carrier, won);
    m.events.push({ type: 'tackle', player: i, won });
    p.busy = Math.min(p.busy, 12);
    if (offence) {
      c.action = 'fall';
      c.busy = FALL_TICKS;
      callFoul(m, i, carrier, offence);
      return true;
    }
    if (!won) return false;
    c.noTouch = 30;
    if (rand(m) < 0.35) {
      c.action = 'fall';
      c.busy = FALL_TICKS;
    }
  }
  if (ball.owner >= 0 && m.players[ball.owner].side === p.side) return false;
  ball.owner = -1;
  ball.vx = p.actX * 6 + (rand(m) - 0.5) * 2;
  ball.vz = p.actZ * 6 + (rand(m) - 0.5) * 2;
  ball.vy = 0.5;
  ball.lastSide = p.side;
  ball.lastPlayer = i;
  ball.shot = false;
  ball.struck = m.tick;
  ball.offside = [];
  p.noTouch = 10;
  return false;
};

// Who touches a loose ball: keepers save or catch, heads meet high balls, feet take the rest.
// A sliding player knocks the ball off a carrier, fairly or not. The player a pass is meant for
// reaches a little further and keeps harder balls more often.
const contacts = (m: MatchState, inputs: Input[]) => {
  const { ball } = m;
  if (m.phase !== 'play') return;

  // Slides: stop at the first that is called a foul.
  if (m.players.some((_, i) => slideContact(m, i))) return;

  if (ball.owner >= 0 || m.phase !== 'play') return;

  let best = -1;
  let bestD = Infinity;
  m.players.forEach((p, i) => {
    if (p.off || p.noTouch > 0 || p.action === 'fall' || p.action === 'celebrate') return;
    const keeperHands = p.role === 'gk' && inOwnBox(m, p.side, ball.x, ball.z);
    const diving = p.action === 'dive';
    let reach = ball.target === i ? RECEIVE_REACH : REACH;
    let top = HEAD_MAX;
    if (keeperHands) {
      reach = diving ? DIVE_REACH : KEEPER_REACH;
      top = diving ? 2.2 : 2.6;
    }
    if (ball.y > top) return;
    const d = dist(p, ball);
    if (keeperHands && d < reach && !atHand(m, p)) return;
    if (d < reach && d < bestD) {
      bestD = d;
      best = i;
    }
  });
  if (best < 0) return;
  const p = m.players[best];
  const keeperHands = p.role === 'gk' && inOwnBox(m, p.side, ball.x, ball.z);
  const rel = len(ball.vx - p.vx, ball.vz - p.vz);

  if (keeperHands) {
    if (ball.shot || rel > 12) {
      const { shot } = ball;
      const result = save(m, best, p.action === 'dive' ? DIVE_REACH : KEEPER_REACH);
      if (result === 'beaten') return;
      m.events.push({ type: 'save', player: best, caught: result === 'caught' });
      // Shown once the ball goes out from it (a catch plays on, and is forgotten).
      if (shot) noteHighlight(m, 'save', best, ball.x, ball.z);
      if (result === 'parried') return;
    }
    if (touch(m, best, restartFor)) return;
    gainBall(m, best, inputs);
    p.vx = 0;
    p.vz = 0;
    return;
  }

  if (touch(m, best, restartFor)) return;

  // A lofted pass meant for this player is brought down on the chest; other high balls are
  // headed.
  if (ball.y > HEAD_MIN && ball.target !== best) {
    // A header: at goal when near it, otherwise cleared forward.
    const f = attackDir(m, p.side);
    const gx = goalX(m, p.side);
    const toGoal = len(gx - p.x, -p.z);
    if (toGoal < 18 && rand(m) < 0.4 + p.skill * 0.4) {
      const tz = (rand(m) - 0.5) * 2 * (GOAL_HALF_WIDTH + 1);
      const a = datan2(tz - p.z, gx - p.x);
      const s = 11 + p.skill * 6;
      release(m, best, dcos(a) * s, -1 + rand(m) * 3, dsin(a) * s, { shot: true, busy: 6 });
    } else {
      const a = datan2(ball.z * -0.2 + (rand(m) - 0.5) * 10, f * 10);
      release(m, best, dcos(a) * 12, 4, dsin(a) * 12, { busy: 6 });
    }
    return;
  }

  // A hard ball can bounce off the feet instead of being taken.
  const meant = ball.target === best;
  const hard = meant ? RECEIVE_HARD : 15;
  const keep = (meant ? 0.65 : 0.35) + p.skill * (meant ? 0.3 : 0.4);
  if (rel > hard && rand(m) > keep) {
    ball.vx = -ball.vx * 0.25 + p.vx;
    ball.vz = -ball.vz * 0.25 + p.vz;
    ball.vy = 1.5;
    ball.lastSide = p.side;
    ball.lastPlayer = best;
    ball.shot = false;
    ball.struck = m.tick;
    p.noTouch = 12;
    return;
  }
  gainBall(m, best, inputs);
};

// Keeps players from walking through each other.
const separate = (m: MatchState) => {
  const ps = m.players;
  for (let i = 0; i < ps.length; i += 1) {
    for (let j = i + 1; j < ps.length; j += 1) {
      const a = ps[i];
      const b = ps[j];
      if (!a.off && !b.off) {
        const dx = b.x - a.x;
        const dz = b.z - a.z;
        const d2 = dx * dx + dz * dz;
        if (d2 < 0.49 && d2 > 1e-6) {
          const d = len(dx, dz);
          const push = (0.7 - d) / 2;
          a.x -= (dx / d) * push;
          a.z -= (dz / d) * push;
          b.x += (dx / d) * push;
          b.z += (dz / d) * push;
        }
      }
    }
  }
};

// In a shootout the people of a side take the kicks in turn, and face them in turn as keeper.
const shootoutControl = (m: MatchState) => {
  const { shootout: so, penalty: pen } = m;
  if (!so || !pen) return;
  ([0, 1] as Side[]).forEach((side) => {
    const slots = slotsOf(m, side);
    if (!slots.length) return;
    const shooting = m.players[pen.taker].side === side;
    const k = so.kicks[shooting ? side : 1 - side].length;
    const s = slots[k % slots.length];
    const i = shooting ? pen.taker : pen.keeper;
    if (m.people[s].control !== i) giveControl(m, s, i);
  });
};

// Who each person controls. The carrier and a restart's taker were given in gainBall and
// below; a pass on its way to a teammate nobody plays goes to the passer's person. Alone on a
// side, a person is switched when someone else is clearly nearer the ball, as before; with
// several, each switches with the pass button, so nobody's player is taken from under them.
const updateControl = (m: MatchState) => {
  const { ball } = m;
  if (m.shootout) {
    shootoutControl(m);
    return;
  }
  const by = controllers(m);
  const pen = m.penalty;
  // A keeper sent off for the foul itself hands the gloves on: the penalty is faced by the new
  // one.
  if (pen && pen.struck < 0) pen.keeper = keeperOf(m, (1 - m.players[pen.taker].side) as Side);
  if (pen) {
    // A side's people facing a penalty: the nearest takes the keeper, and keeps them until it
    // is over.
    const k = m.players[pen.keeper];
    if (by[pen.keeper] < 0 && slotsOf(m, k.side).length) {
      const s = nearestSlot(m, k.side, k.x, k.z);
      by[m.people[s].control] = -1;
      giveControl(m, s, pen.keeper);
      by[pen.keeper] = s;
    }
  }
  m.people.forEach((person, s) => {
    if (pen && person.control === pen.keeper) return;
    const side = m.setup.slots[s];
    const current = m.players[person.control];
    if (current.off) {
      const next = chaserOf(
        m,
        side,
        m.people.map((q) => q.control)
      );
      if (next >= 0) person.control = next;
    }
    if (m.phase === 'restart' && m.restart?.side === side && by[m.restart.taker] < 0) {
      if (nearestSlot(m, side, m.restart.x, m.restart.z) === s) {
        giveControl(m, s, m.restart.taker);
        by[m.restart.taker] = s;
      }
      return;
    }
    if (ball.owner >= 0 && m.players[ball.owner].side === side) return;
    // A pass on its way to a teammate nobody plays: the person whose player is nearest takes
    // the receiver (as in co-op football games), so with several people a side the ball goes
    // round them instead of staying with whoever passed.
    if (ball.target >= 0 && m.players[ball.target].side === side) {
      const q = m.players[ball.target];
      if (by[ball.target] < 0 && nearestSlot(m, side, q.x, q.z) === s) {
        giveControl(m, s, ball.target);
        by[ball.target] = s;
      }
      return;
    }
    const alone = slotsOf(m, side).length === 1;
    const others = m.people.filter((q, k) => k !== s).map((q) => q.control);
    const nearest = chaserOf(m, side, others);
    if (nearest < 0) return;
    const keeperIdle = current.role === 'gk' && ball.owner !== person.control;
    if (keeperIdle || (alone && dist(current, ball) > dist(m.players[nearest], ball) + 12))
      person.control = nearest;
  });
};

// A pass on its way to a person's player: with the stick at rest the player goes to meet it, and
// a stick near the ball's path says how: a step to either side (up to RECEIVE_SIDE), letting the
// ball run on to take it further (up to RECEIVE_RUN) or coming toward it to take it sooner (up to
// RECEIVE_COME); sprint attacks it. The first touch then follows the stick too (gainBall).
// Pointed clearly across the path (or away from a ball that has stopped) the person is making a
// run of their own: undefined, so the player goes where the stick says, until the ball's last
// RECEIVE_WINDOW seconds, when a player still near its line meets it. Without the help the stick
// alone made people run past their passes; without the way out the player was stuck on the
// ball's line until it arrived.
const receiveMove = (
  m: MatchState,
  i: number,
  dir: [number, number] | undefined,
  sprint: boolean
): Move | undefined => {
  const { ball } = m;
  if (ball.owner >= 0 || ball.target !== i) return undefined;
  const p = m.players[i];
  const speed = len(ball.vx, ball.vz);
  if (speed < 0.8) {
    // A ball that has stopped (or nearly): go and get it, unless pointed away from it.
    const d = dist(p, ball);
    if (d > 14) return undefined;
    if (dir && d > 1 && (dir[0] * (ball.x - p.x) + dir[1] * (ball.z - p.z)) / d < -0.2)
      return undefined;
    return toward(p, ball.x, ball.z, sprint || d > 5);
  }
  const ux = ball.vx / speed;
  const uz = ball.vz / speed;
  // How far along its path the ball can still go: in the air to where it lands, then rolling
  // to a stop on the grass. The meeting point stays short of that.
  // On the ground, as far as it still arrives with some pace (3 m/s), so nobody waits for a
  // ball crawling up to them.
  const arrive = 3;
  let soonest = 0.5;
  let reachable =
    Math.max(0, speed * speed - arrive * arrive) /
    (2 * (ROLL_FIXED + (ROLL_PER_SPEED * (speed + arrive)) / 2));
  if (ball.y > BALL_RADIUS + 0.05 || ball.vy > 0) {
    // A ball in the air is best met where it comes down.
    const down = dist(ball, landing(ball));
    reachable = down + 2;
    // Coming to meet it stops short of running under it while it is over their head.
    if (ball.y > HEAD_MAX || ball.vy > 0) soonest = Math.max(soonest, down - 1.5);
  }
  // Where the player is along the path, moved on by the stick: with the ball to let it run,
  // against it to come and meet it.
  let s = (p.x - ball.x) * ux + (p.z - ball.z) * uz;
  let side = 0;
  if (dir) {
    const along = dir[0] * ux + dir[1] * uz;
    const across = -dir[0] * uz + dir[1] * ux;
    // In its last moments a ball reaching a player still near its line is taken, wherever the
    // stick points: running across the path then meets it instead of running past.
    const offLine = -(p.x - ball.x) * uz + (p.z - ball.z) * ux;
    const arriving =
      s > 0 && s < speed * RECEIVE_WINDOW && Math.abs(offLine) < RECEIVE_SIDE + RECEIVE_REACH;
    if (Math.abs(across) > RECEIVE_FREE && !arriving) return undefined;
    side = across * RECEIVE_SIDE;
    // Letting a slow ball run would only mean waiting for it: the run grows with its pace. It
    // also shrinks as the ball gets near (`s` is how far ahead of it the player is), so the
    // ball catches up instead of the player running away from it.
    if (along > 0) s += along * Math.min(RECEIVE_RUN, speed * 0.3, Math.max(0, s) * 0.35);
    else s += along * RECEIVE_COME;
  }
  s = clamp(s, soonest, Math.max(soonest, reachable));
  const tx = ball.x + ux * s - uz * side;
  const tz = ball.z + uz * s + ux * side;
  if (dist(p, { x: tx, z: tz }) > 14) return undefined;
  const far = dist(p, { x: tx, z: tz });
  return toward(p, tx, tz, sprint || far > 5);
};

// `orders` come from outside the people's inputs (online, the video referee's: var.ts).
export const step = (m: MatchState, inputs: Input[], orders: readonly Order[] = []): void => {
  m.events = [];
  m.tick += 1;
  const { ball } = m;

  // A review by the video referee: the match stands still while it plays (var.ts).
  varWindow(m);
  applyOrders(m, orders);
  if (m.varReview) {
    stepVar(m, restartFor);
    m.people.forEach((person, s) => {
      person.prev = buttons(inputs[s] ?? NO_INPUT);
    });
    return;
  }

  // A replay: the match stands still while it plays (replay.ts).
  if (m.replay || replayDue(m)) {
    stepReplay(m, inputs);
    m.people.forEach((person, s) => {
      person.prev = buttons(inputs[s] ?? NO_INPUT);
    });
    return;
  }

  if (m.phase === 'goal' || m.phase === 'halftime') {
    m.wait -= 1;
    if (m.wait <= 0) {
      if (m.phase === 'halftime') {
        m.half = 2;
        setRestart(m, 'kickoff', 1, 0, 0);
        m.events.push({ type: 'whistle', kind: 'start' });
      } else {
        const last = m.scorers[m.scorers.length - 1];
        setRestart(m, 'kickoff', last ? ((1 - last.side) as Side) : 0, 0, 0);
      }
    }
  } else if (m.phase === 'shootout' && m.shootout) {
    m.wait -= 1;
    const so = m.shootout;
    if (m.wait <= 0 && so.winner !== undefined) {
      m.phase = 'over';
      m.events.push({ type: 'whistle', kind: 'end' });
      fullTime(m);
    } else if (m.wait <= 0) {
      setRestart(m, 'penalty', so.turn, 0, 0, nextTaker(m, so, so.turn));
    }
  } else if (m.phase === 'restart' && !sceneHolds(m)) {
    // Waiting for players still running to their places doesn't count toward a person's
    // patience.
    if (!(m.restart?.going && m.wait <= 0)) m.wait -= 1;
  }
  if (m.phase === 'over') {
    m.players.forEach((p) => moveBusy(p));
    m.people.forEach((person, s) => {
      person.prev = buttons(inputs[s] ?? NO_INPUT);
    });
    return;
  }

  m.people.forEach((_, s) => {
    const code = inputs[s]?.sub;
    if (code) subFromInput(m, m.setup.slots[s], code);
  });
  stepScene(m);
  updateControl(m);
  const by = controllers(m);

  const chasers: [number, number] = [-1, -1];
  ([0, 1] as Side[]).forEach((side) => {
    if (ball.owner >= 0 && (m.players[ball.owner].side === side || inHands(m) >= 0)) return;
    const mine = slotsOf(m, side).map((s) => m.people[s].control);
    // A person's teammates help press only when no person's player is near the ball.
    if (mine.some((i) => dist(m.players[i], ball) < 9)) return;
    chasers[side] = chaserOf(m, side, mine);
  });

  const restart = m.phase === 'restart' ? m.restart : undefined;
  const wall = restart?.kind === 'freekick' || restart?.kind === 'penalty';

  m.players.forEach((p, i) => {
    if (p.off) return;
    if (p.noTouch > 0) p.noTouch -= 1;
    if (p.busy > 0) {
      p.busy -= 1;
      moveBusy(p);
      if (p.busy === 0) p.action = 'none';
      return;
    }
    const scripted = sceneMove(m, i);
    if (scripted) {
      movePlayer(p, scripted.move, false);
      p.action = scripted.action;
      if (scripted.face !== undefined && len(p.vx, p.vz) < 0.6) turnTo(p, scripted.face);
      return;
    }
    // A pose a scene left (cheering, arguing) ends with it.
    if (p.action !== 'none') p.action = 'none';
    const { side } = p;
    const s = by[i];
    const hasBall = ball.owner === i;
    let want: Move = { x: 0, z: 0, sprint: false };

    const place = goingOf(m, i);
    const so = m.shootout;
    const duelKeeper = m.penalty?.keeper === i && (m.phase === 'restart' || m.phase === 'play');
    if (place) {
      want = toward(p, place.x, place.z, true);
    } else if (duelKeeper && s >= 0) {
      want = keeperDuel(m, s, inputs[s] ?? NO_INPUT, i);
    } else if (so && !duelKeeper && restart?.taker !== i) {
      // A shootout: everyone not in the kick walks to where they wait for theirs.
      const next = m.phase === 'shootout' ? nextTaker(m, so, so.turn) : undefined;
      const spot = waitingSpot(m, so, i, next);
      const d = len(spot.x - p.x, spot.z - p.z);
      if (d > 0.3) want = toward(p, spot.x, spot.z, d > 12);
      if (d < 0.6) want = { ...want, walk: true };
      if (d < 0.3 && len(p.vx, p.vz) < 0.6) turnTo(p, spot.face);
    } else if (restart && (restart.taker === i || wall || restart.kind === 'penalty')) {
      // The taker waits on the ball; at a free kick or penalty everyone holds their place.
      want = { x: 0, z: 0, sprint: false };
    } else if (m.phase === 'goal' || m.phase === 'halftime') {
      want = toward(p, p.x * 0.98, p.z * 0.98);
    } else if (s >= 0) {
      const input = inputs[s] ?? NO_INPUT;
      const liveNow = m.phase === 'play';
      const others = m.people.filter((_, k) => k !== s).map((q) => q.control);
      if (liveNow) personActs(m, s, input, others);
      const dir = stick(input);
      const theirs = ball.owner < 0 || m.players[ball.owner].side !== side;
      const receive = liveNow ? receiveMove(m, i, dir, input.sprint) : undefined;
      if (receive) want = receive;
      else if (liveNow && theirs && input.through && ball.target < 0)
        want = press(m, i, input.sprint);
      else if (dir) want = { x: dir[0], z: dir[1], sprint: input.sprint };
    } else if (p.role === 'gk') {
      if (goesForFeet(m, i)) {
        const beaten = ball.owner;
        if (takesFromFeet(m, i)) {
          m.players[beaten].noTouch = 30;
          m.events.push({ type: 'save', player: i, caught: true });
          gainBall(m, i, inputs);
        }
      } else want = keeper(m, i);
    } else if (hasBall && m.phase === 'play') {
      want = cpuCarrier(m, i);
    } else {
      want = offBall(m, i, chasers);
      if (m.phase === 'play' && !sideHasPeople(m, side)) {
        const t = cpuTackle(m, i);
        if (t === 'stand') standingTackle(m, i, CPU[m.setup.difficulty].skill);
        else if (t === 'slide' && ball.owner >= 0) {
          const c = m.players[ball.owner];
          startSlide(m, i, c.x + c.vx * 0.3 - p.x, c.z + c.vz * 0.3 - p.z);
        }
      }
    }
    if (restart && restart.taker !== i && restart.kind === 'kickoff') {
      // Before the kick-off the CPU's players wait where they were put; a person may move, but
      // nobody crosses into the other half and the other team stays out of the centre circle.
      if (s < 0) want = { x: 0, z: 0, sprint: false };
      const f = attackDir(m, side);
      if ((p.x + want.x) * f > -0.5 && !(side === restart.side && p.num === 10)) want.x = 0;
      const d = len(p.x - restart.x, p.z - restart.z);
      if (side !== restart.side && d < KICKOFF_CLEAR + 1 && d > 0.01) {
        const ux = (p.x - restart.x) / d;
        const uz = (p.z - restart.z) / d;
        const inward = -(want.x * ux + want.z * uz);
        if (inward > 0) want = { ...want, x: want.x + inward * ux, z: want.z + inward * uz };
      }
    }
    if (p.busy === 0) movePlayer(p, want, ball.owner === i);
    // The keeper facing a penalty keeps facing the ball while stepping along the line.
    if (duelKeeper && m.phase === 'restart' && !place && p.busy === 0)
      p.face = datan2(ball.z - p.z, ball.x - p.x);
  });

  m.players.forEach((p) => {
    if (p.off) return;
    p.x += p.vx * DT;
    p.z += p.vz * DT;
    p.x = clamp(p.x, -HALF_LENGTH - PITCH_MARGIN, HALF_LENGTH + PITCH_MARGIN);
    p.z = clamp(p.z, -HALF_WIDTH - PITCH_MARGIN, HALF_WIDTH + PITCH_MARGIN);
  });
  separate(m);
  giveRoom(m);
  if (m.phase === 'restart' && m.restart?.kind === 'kickoff') keepKickoffShape(m, m.restart);
  if (m.phase === 'restart' && m.restart && m.restart.kind !== 'throw') {
    const r = m.restart;
    if (r.kind === 'freekick' || r.kind === 'corner')
      clearCircle(m, (1 - r.side) as Side, r.x, r.z, WALL_DISTANCE - 0.5, r.going);
  }

  if (m.phase === 'restart') goToPlaces(m);
  if (m.phase === 'restart') takeRestart(m, inputs, controllers(m));
  if (m.phase !== 'restart') moveBall(m);
  contacts(m, inputs);
  const pen = m.penalty;
  if (pen && pen.struck >= 0) {
    if (m.shootout) {
      // A kick in the shootout is missed once someone has the ball, it stops short or it has
      // been rolling about for too long (a goal or a ball out ended it already).
      const stopped = len(ball.vx, ball.vz) < 0.8 && ball.y < BALL_RADIUS + 0.1;
      if (ball.owner >= 0 || stopped || m.tick - pen.struck > SHOOTOUT_KICK_MAX) endKick(m, false);
    } else if (m.phase !== 'play' || ball.owner >= 0 || !ball.shot) {
      // A penalty in the match: once saved, missed or in, play goes on as usual.
      m.penalty = undefined;
    }
  }
  moveOffPitch(m);
  moveOfficials(m);

  if ((m.phase === 'play' || m.phase === 'restart') && !m.shootout) {
    if (m.think[0] > 0) m.think[0] -= 1;
    if (m.think[1] > 0) m.think[1] -= 1;
    m.clock += HALF_SECONDS / (m.setup.halfMinutes * 60 * TICK_RATE);
    const endOfHalf = m.half === 1 ? HALF_SECONDS : MATCH_SECONDS;
    if (m.clock >= endOfHalf && m.phase === 'play' && !ball.shot) {
      m.clock = endOfHalf;
      m.events.push({ type: 'whistle', kind: m.half === 1 ? 'half' : 'end' });
      if (m.half === 1) {
        m.phase = 'halftime';
        m.wait = HALFTIME_WAIT;
      } else if (m.setup.shootout && m.score[0] === m.score[1]) {
        startShootout(m);
      } else {
        m.phase = 'over';
        fullTime(m);
      }
      ball.owner = -1;
    }
  }
  m.people.forEach((person, s) => {
    person.prev = buttons(inputs[s] ?? NO_INPUT);
  });
};

export const minuteOf = (m: MatchState): number => Math.floor(m.clock / 60);

// The winner, on goals or, after a draw, on penalties.
export const winnerOf = (m: MatchState): Side | undefined => {
  if (m.score[0] === m.score[1]) return m.shootout?.winner;
  return m.score[0] > m.score[1] ? 0 : 1;
};
