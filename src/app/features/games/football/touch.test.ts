import { describe, expect, it } from 'vitest';
import { merge, NO_INPUT } from './controls';
import { packInput } from './engine/net';
import { TouchPad } from './touch';

describe('FIFUMA touch controls', () => {
  it('moves, sprints and passes independently with the same inputs online', () => {
    const pad = new TouchPad();
    pad.press(1, 'stick');
    pad.move(1, 0.1, 0);
    expect(pad.input()).toEqual(NO_INPUT);
    pad.move(1, 2, -2);
    pad.press(2, 'sprint');
    pad.press(3, 'pass');
    expect(packInput(merge(NO_INPUT, pad.input()))).toEqual([71, -71, 3]);
    pad.sent();
    pad.release(3);
    expect(pad.input()).toEqual({ ...NO_INPUT, mx: 71, mz: -71, sprint: true });
    pad.release(1);
    expect(pad.input()).toEqual({ ...NO_INPUT, sprint: true });
  });

  it('keeps a short tap until a step actually takes it', () => {
    const pad = new TouchPad();
    pad.press(1, 'through');
    pad.release(1);
    expect(pad.input()?.through).toBe(true);
    expect(pad.input()?.through).toBe(true);
    pad.sent();
    expect(pad.input()).toBeUndefined();
  });

  it.each(['shoot', 'lob'] as const)('holds %s across ticks until release', (action) => {
    const pad = new TouchPad();
    pad.press(1, action);
    const first = pad.input();
    pad.sent();
    expect(pad.input()?.[action]).toBe(true);
    pad.release(1);
    expect(pad.input()).toBeUndefined();
    expect(first?.[action]).toBe(true);
  });

  it('ignores stray fingers and clears cancelled or interrupted touches', () => {
    const pad = new TouchPad();
    pad.press(1, 'stick');
    pad.move(1, -1, 0);
    expect(pad.press(2, 'stick')).toBe(false);
    pad.move(2, 1, 0);
    pad.release(2);
    pad.press(3, 'shoot');
    pad.release(3, true);
    expect(pad.input()).toEqual({ ...NO_INPUT, mx: -100 });
    pad.press(4, 'pass');
    pad.clear();
    pad.move(1, 1, 0);
    expect(pad.input()).toBeUndefined();
    expect(pad.held).toEqual(NO_INPUT);
  });
});
