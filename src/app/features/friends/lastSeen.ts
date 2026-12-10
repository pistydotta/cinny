import { useEffect, useState } from 'react';
import { useMatrixClient } from '../../hooks/useMatrixClient';

// The SDK's User.getLastActiveTs() is "when this client processed the presence event" minus
// its last_active_ago. On every page load the IndexedDB store replays presence events saved
// days ago as if they had just arrived, so everyone offline looked "seen just now". Asking the
// server instead gives a last_active_ago measured from the moment it answers.

const FRESH_MS = 60_000;

type Known = { at: number | undefined; fetchedAt: number };
const known = new Map<string, Known>();
const pending = new Map<string, Promise<Known>>();

export const lastActiveFrom = (fetchedAt: number, lastActiveAgo: unknown): number | undefined =>
  typeof lastActiveAgo === 'number' && lastActiveAgo >= 0 ? fetchedAt - lastActiveAgo : undefined;

// When an offline friend was last active, from the server; undefined until it answers, or when
// it doesn't know. `presence` is a dependency so a friend who just went offline is asked again.
export const useLastSeen = (userId: string, enabled: boolean, presence?: string) => {
  const mx = useMatrixClient();
  const [at, setAt] = useState<number | undefined>(() => known.get(userId)?.at);

  useEffect(() => {
    if (!enabled) return undefined;
    let alive = true;
    const cached = known.get(userId);
    if (cached && Date.now() - cached.fetchedAt < FRESH_MS) {
      setAt(cached.at);
      return undefined;
    }
    const ask = async (): Promise<Known> => {
      try {
        const res = await mx.getPresence(userId);
        const fetchedAt = Date.now();
        return { at: lastActiveFrom(fetchedAt, res.last_active_ago), fetchedAt };
      } catch {
        return { at: undefined, fetchedAt: Date.now() };
      } finally {
        pending.delete(userId);
      }
    };
    const request: Promise<Known> = pending.get(userId) ?? ask();
    pending.set(userId, request);
    request.then((result) => {
      known.set(userId, result);
      if (alive) setAt(result.at);
    });
    return () => {
      alive = false;
    };
  }, [mx, userId, enabled, presence]);

  return enabled ? at : undefined;
};
