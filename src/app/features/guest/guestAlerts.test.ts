import { describe, expect, it } from 'vitest';
import { requestTag, unseenRequests, withSeen } from './guestAlerts';

const joao = { userId: '@joao:x', message: null, askedAt: '2026-12-22T12:00:00.000Z' };
const bia = { userId: '@bia:x', message: 'oi', askedAt: '2026-12-22T12:01:00.000Z' };

describe('guest request alerts', () => {
  it('uses the same tag as the push', () => {
    expect(requestTag(joao)).toBe('guest-request:@joao:x:2026-12-22T12:00:00.000Z');
  });

  it('leaves out what was seen, until the same person asks again', () => {
    const seen = withSeen(new Set(), [joao]);
    expect(unseenRequests([joao, bia], seen)).toEqual([bia]);
    const again = { ...joao, askedAt: '2026-12-22T13:00:00.000Z' };
    expect(unseenRequests([again], seen)).toEqual([again]);
  });

  it('keeps the same set when nothing is new', () => {
    const seen = withSeen(new Set(), [joao, bia]);
    expect(withSeen(seen, [bia])).toBe(seen);
  });
});
