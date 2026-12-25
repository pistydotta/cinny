/* eslint-disable no-param-reassign */
import { dsqrt } from '../../horde/engine/dmath';
import { AIR_DRAG, BALL_RADIUS, DT, GRAVITY, ROLL_FIXED, ROLL_PER_SPEED } from './data';
import { Ball } from './types';

// How a ball nobody has moves: it flies, bounces and rolls. match.ts moves the real one with
// `fly`; kicks (actions.ts), receivers and keepers run a copy ahead with the same function, so
// what they expect is what happens.

export type Flight = Pick<Ball, 'x' | 'y' | 'z' | 'vx' | 'vy' | 'vz'>;

// One tick of it.
export const fly = (b: Flight): void => {
  const speed = dsqrt(b.vx * b.vx + b.vz * b.vz);
  if (b.y > BALL_RADIUS + 0.001 || b.vy > 0) {
    b.vy -= GRAVITY * DT;
    const drag = 1 - AIR_DRAG * dsqrt(speed * speed + b.vy * b.vy) * DT;
    b.vx *= drag;
    b.vz *= drag;
    b.vy *= drag;
  } else if (speed > 0) {
    const next = Math.max(0, speed - (ROLL_FIXED + ROLL_PER_SPEED * speed) * DT);
    b.vx *= next / speed;
    b.vz *= next / speed;
  }
  b.x += b.vx * DT;
  b.y += b.vy * DT;
  b.z += b.vz * DT;
  if (b.y < BALL_RADIUS) {
    b.y = BALL_RADIUS;
    if (b.vy < -1.8) {
      b.vy = -b.vy * 0.5;
      b.vx *= 0.88;
      b.vz *= 0.88;
    } else b.vy = 0;
  }
};

export const copyFlight = ({ x, y, z, vx, vy, vz }: Flight): Flight => ({ x, y, z, vx, vy, vz });

// Where a ball in the air first comes down, and in how many seconds.
export const landing = (ball: Flight): { x: number; z: number; t: number } => {
  const b = copyFlight(ball);
  let n = 0;
  // In the air it only ever slows upward; the bounce is the one time it speeds up again.
  for (let { vy } = b; n < 400; n += 1) {
    fly(b);
    if (b.y <= BALL_RADIUS || b.vy > vy) break;
    vy = b.vy;
  }
  return { x: b.x, z: b.z, t: n * DT };
};

// The height of a ball kicked from height `from` at `h` m/s along the ground and `vy` up, once
// it has gone `d` meters (as if there were no ground, so a miss tells by how much).
const heightAt = (h: number, vy: number, from: number, d: number): number => {
  let vh = h;
  let v = vy;
  let y = from;
  let s = 0;
  for (let n = 0; n < 400; n += 1) {
    v -= GRAVITY * DT;
    const drag = 1 - AIR_DRAG * dsqrt(vh * vh + v * v) * DT;
    vh *= drag;
    v *= drag;
    const step = vh * DT;
    if (s + step >= d) return y + v * DT * ((d - s) / step);
    s += step;
    y += v * DT;
  }
  return y;
};

// The upward speed that has the ball at height `to` after `d` meters, the air's drag included.
// The height is very nearly a straight line in it, so two corrections land within centimeters.
export const liftFor = (h: number, d: number, from: number, to: number): number => {
  const t = d / h;
  let a = (to - from) / t + (GRAVITY * t) / 2;
  let b = a + 1;
  let ya = heightAt(h, a, from, d);
  for (let k = 0; k < 2; k += 1) {
    const yb = heightAt(h, b, from, d);
    if (yb === ya) return b;
    const next = b + ((to - yb) * (b - a)) / (yb - ya);
    a = b;
    ya = yb;
    b = next;
  }
  return b;
};
