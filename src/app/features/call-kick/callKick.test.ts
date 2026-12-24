import { describe, expect, it } from 'vitest';
import {
  CALL_KICK_TYPE,
  countdown,
  createCallKickApi,
  isNewKick,
  leftByKick,
  readCallKick,
} from './callKick';

describe('countdown', () => {
  it('counts whole seconds and never reaches zero early', () => {
    expect(countdown(60_000)).toBe('1:00');
    expect(countdown(41_200)).toBe('0:42');
    expect(countdown(1)).toBe('0:01');
    expect(countdown(3_600_000)).toBe('60:00');
    expect(countdown(-5)).toBe('0:00');
  });
});

describe('isNewKick', () => {
  it('takes a kick from during this call', () => {
    expect(isNewKick({ by: '@a:t', agoMs: 200, blockedMs: 0 }, 5000, 9000)).toBe(true);
    // The computer slept through it.
    expect(isNewKick({ by: '@a:t', agoMs: 600_000, blockedMs: 0 }, 5000, 700_000)).toBe(true);
  });

  it('ignores one from before it, shown again by a reload or a forged event', () => {
    expect(isNewKick({ by: '@a:t', agoMs: 6000, blockedMs: 0 }, 5000, 9000)).toBe(false);
    expect(isNewKick(null, 0)).toBe(false);
  });
});

describe('readCallKick', () => {
  it('reads a kick and the end of a block', () => {
    expect(readCallKick({ user_id: '@a:t', minutes: 5 })).toEqual({
      target: '@a:t',
      minutes: 5,
      lifted: false,
    });
    expect(readCallKick({ user_id: '@a:t', lifted: true })?.lifted).toBe(true);
  });

  it('refuses anything else', () => {
    expect(readCallKick({})).toBeUndefined();
    expect(readCallKick({ user_id: 'a', minutes: 5 })).toBeUndefined();
    expect(readCallKick({ user_id: '@a:t', minutes: 999 })).toBeUndefined();
  });
});

describe('leftByKick', () => {
  const event = (type: string, sender: string, ts: number, content = {}) => ({
    getType: () => type,
    getSender: () => sender,
    getTs: () => ts,
    getContent: () => content as Record<string, unknown>,
  });
  const kick = event(CALL_KICK_TYPE, '@mod:t', 1000, { user_id: '@a:t', minutes: 0 });

  it('is true just after the kick, for the person kicked only', () => {
    const left = event('call.member', '@a:t', 1200);
    const other = event('call.member', '@b:t', 1300);
    expect(leftByKick([kick, left, other], left)).toBe(true);
    expect(leftByKick([kick, left, other], other)).toBe(false);
  });

  it('is false for leaving later, before it, or in another timeline', () => {
    const later = event('call.member', '@a:t', 30_000);
    expect(leftByKick([kick, later], later)).toBe(false);
    expect(leftByKick([later, kick], later)).toBe(false);
    expect(leftByKick([kick], later)).toBe(false);
  });
});

describe('createCallKickApi', () => {
  it('names the room and the person in the path', async () => {
    const calls: [string, RequestInit | undefined][] = [];
    const api = createCallKickApi(
      () => 'token',
      async (input, init) => {
        calls.push([String(input), init]);
        return new Response(JSON.stringify({ kick: null }));
      }
    );
    await api.kick('!r:t', '@a:t', 1);
    expect(await api.last('!r:t', '@a:t')).toBeNull();
    await api.allow('!r:t', '@a:t');
    expect(calls.map(([url, init]) => [url, init?.method])).toEqual([
      ['/api/calls/!r%3At/kicks/%40a%3At', 'POST'],
      ['/api/calls/!r%3At/kicks/%40a%3At', 'GET'],
      ['/api/calls/!r%3At/kicks/%40a%3At', 'DELETE'],
    ]);
    expect(calls[0][1]?.body).toBe('{"minutes":1}');
  });
});
