import { describe, expect, it } from 'vitest';
import { LoadedEvent, unreadInLoadedEvents } from './loadedUnread';

const message = (id: string, ts: number): LoadedEvent => ({ id, ts, notifies: true });
const call = (id: string, ts: number): LoadedEvent => ({ id, ts, notifies: false });

describe('unreadInLoadedEvents', () => {
  it('is read when the receipt is on the last event', () => {
    const events = [message('a', 1), call('b', 2)];
    expect(unreadInLoadedEvents({ events, readUpToId: 'b', receiptTs: 2, serverTotal: 0 })).toBe(
      false
    );
  });

  it('is read when only call events follow the receipt', () => {
    const events = [message('a', 1), call('b', 2), call('c', 3)];
    expect(unreadInLoadedEvents({ events, readUpToId: 'a', receiptTs: 1, serverTotal: 0 })).toBe(
      false
    );
  });

  it('is unread when a message follows the receipt', () => {
    const events = [call('a', 1), message('b', 2), call('c', 3)];
    expect(unreadInLoadedEvents({ events, readUpToId: 'a', receiptTs: 1, serverTotal: 1 })).toBe(
      true
    );
  });

  it('uses the receipt time when its event is not loaded', () => {
    const events = [message('a', 5), call('b', 6), call('c', 7)];
    expect(unreadInLoadedEvents({ events, readUpToId: null, receiptTs: 5, serverTotal: 0 })).toBe(
      false
    );
    expect(unreadInLoadedEvents({ events, readUpToId: null, receiptTs: 4, serverTotal: 0 })).toBe(
      true
    );
  });

  it('is read when only call events are loaded and the receipt is newer than the oldest', () => {
    const events = [call('a', 5), call('b', 6), call('c', 7)];
    expect(unreadInLoadedEvents({ events, readUpToId: null, receiptTs: 5, serverTotal: 0 })).toBe(
      false
    );
  });

  it("asks the server's count when call events hide what lies behind the receipt", () => {
    const events = [call('a', 5), call('b', 6), call('c', 7)];
    expect(unreadInLoadedEvents({ events, readUpToId: null, receiptTs: 1, serverTotal: 0 })).toBe(
      false
    );
    expect(unreadInLoadedEvents({ events, readUpToId: null, receiptTs: 1, serverTotal: 2 })).toBe(
      true
    );
  });

  it('is unread with a message and no receipt at all', () => {
    const events = [message('a', 1)];
    expect(
      unreadInLoadedEvents({ events, readUpToId: null, receiptTs: undefined, serverTotal: 0 })
    ).toBe(true);
  });
});
