import { describe, expect, it, vi } from 'vitest';
import { createSpeakersFeed } from './speakersFeed';

const manualTimers = () => {
  const running = new Set<() => void>();
  return {
    running,
    tick: () => running.forEach((run) => run()),
    timers: {
      setInterval: (run: () => void) => {
        running.add(run);
        return run;
      },
      clearInterval: (timer: unknown) => {
        running.delete(timer as () => void);
      },
    },
  };
};

describe('createSpeakersFeed', () => {
  it('reads at once on subscribe and on each tick', () => {
    let users: string[] = ['@a:x'];
    const { tick, timers } = manualTimers();
    const feed = createSpeakersFeed(() => users, 100, timers);
    const listener = vi.fn();
    feed.subscribe(listener);

    expect([...feed.get()]).toEqual(['@a:x']);
    users = ['@a:x', '@b:x'];
    tick();
    expect([...feed.get()]).toEqual(['@a:x', '@b:x']);
    expect(listener).toHaveBeenCalledTimes(2);
  });

  it('re-renders nobody while the same people are talking', () => {
    let users = ['@a:x'];
    const { tick, timers } = manualTimers();
    const feed = createSpeakersFeed(() => users, 100, timers);
    const listener = vi.fn();
    feed.subscribe(listener);
    const first = feed.get();

    users = ['@a:x']; // a new array, same people
    tick();
    tick();
    expect(feed.get()).toBe(first);
    expect(listener).toHaveBeenCalledTimes(1);
  });

  it('one timer however many components listen, stopped with the last one', () => {
    const { running, timers } = manualTimers();
    const feed = createSpeakersFeed(() => ['@a:x'], 100, timers);
    const offA = feed.subscribe(() => undefined);
    const offB = feed.subscribe(() => undefined);
    expect(running.size).toBe(1);

    offA();
    expect(running.size).toBe(1);
    offB();
    expect(running.size).toBe(0);
    expect(feed.get().size).toBe(0);
  });

  it('nobody talks while the call page is missing, reloading or too old to answer', () => {
    const { tick, timers } = manualTimers();
    let read: () => string[] | undefined = () => ['@a:x'];
    const feed = createSpeakersFeed(() => read(), 100, timers);
    feed.subscribe(() => undefined);
    expect(feed.get().size).toBe(1);

    read = () => {
      throw new Error('cross-origin or gone');
    };
    tick();
    expect(feed.get().size).toBe(0);

    read = () => undefined;
    tick();
    expect(feed.get().size).toBe(0);
  });
});
