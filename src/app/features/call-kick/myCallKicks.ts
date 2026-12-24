import { useCallback, useEffect, useMemo, useState } from 'react';
import { atom, useAtomValue, useSetAtom, useStore } from 'jotai';
import { useMatrixClient } from '../../hooks/useMatrixClient';
import { createCallKickApi, LastKick } from './callKick';

// The calls I was taken out of, by room: who did it and, on this device's clock, until when I
// can't come back. The server refuses me either way; this is what the app says about it.
export type MyCallKick = { by: string; until: number };

export const myCallKicksAtom = atom<Record<string, MyCallKick>>({});

export const useCallKickApi = () => {
  const mx = useMatrixClient();
  return useMemo(() => createCallKickApi(() => mx.getAccessToken()), [mx]);
};

export const useSetMyCallKick = () => {
  const setKicks = useSetAtom(myCallKicksAtom);
  return useCallback(
    (roomId: string, kick: LastKick | null) =>
      setKicks((all) => {
        const { [roomId]: old, ...rest } = all;
        if (kick) return { ...rest, [roomId]: { by: kick.by, until: Date.now() + kick.blockedMs } };
        return old ? rest : all;
      }),
    [setKicks]
  );
};

/** Asked when a call is about to start, so it never answers from an old render. */
export const useIsKeptOut = () => {
  const store = useStore();
  return useCallback(
    (roomId: string) => (store.get(myCallKicksAtom)[roomId]?.until ?? 0) > Date.now(),
    [store]
  );
};

/** My kick from this room's call, with the time left counting down. */
export const useMyCallKick = (roomId: string): { by: string; leftMs: number } | undefined => {
  const kick = useAtomValue(myCallKicksAtom)[roomId];
  const [now, setNow] = useState(Date.now);
  const until = kick?.until ?? 0;

  useEffect(() => {
    setNow(Date.now());
    if (until <= Date.now()) return undefined;
    const timer = window.setInterval(() => {
      setNow(Date.now());
      if (until <= Date.now()) window.clearInterval(timer);
    }, 500);
    return () => window.clearInterval(timer);
  }, [until]);

  return kick && { by: kick.by, leftMs: Math.max(0, until - now) };
};
