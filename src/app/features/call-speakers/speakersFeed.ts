// Who is talking in the call, for every green ring in the app. The call page works it out from
// LiveKit (src/element-call/speakers.js); one timer per call reads it, however many components
// show it, and only a change re-renders them.
export const SPEAKERS_POLL_MS = 100;

const NOBODY: Set<string> = new Set();

export type SpeakersFeed = {
  subscribe: (listener: () => void) => () => void;
  get: () => Set<string>;
};

type Timers = {
  setInterval: (run: () => void, ms: number) => unknown;
  clearInterval: (timer: unknown) => void;
};

const sameUsers = (users: readonly string[] | undefined, set: Set<string>): boolean =>
  (users?.length ?? 0) === set.size && (users ?? []).every((userId) => set.has(userId));

export function createSpeakersFeed(
  read: () => readonly string[] | undefined,
  interval = SPEAKERS_POLL_MS,
  timers: Timers = {
    setInterval: (run, ms) => globalThis.setInterval(run, ms),
    clearInterval: (timer) => globalThis.clearInterval(timer as number),
  }
): SpeakersFeed {
  const listeners = new Set<() => void>();
  let current = NOBODY;
  let timer: unknown;

  const poll = () => {
    let users: readonly string[] | undefined;
    try {
      users = read();
    } catch {
      // The call page is reloading or gone: nobody is talking.
      users = undefined;
    }
    if (sameUsers(users, current)) return;
    current = users?.length ? new Set(users) : NOBODY;
    listeners.forEach((listener) => listener());
  };

  return {
    subscribe(listener) {
      listeners.add(listener);
      if (timer === undefined) {
        poll();
        timer = timers.setInterval(poll, interval);
      }
      return () => {
        listeners.delete(listener);
        if (listeners.size > 0 || timer === undefined) return;
        timers.clearInterval(timer);
        timer = undefined;
        current = NOBODY;
      };
    },
    get: () => current,
  };
}
