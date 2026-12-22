import { useCallback, useEffect, useMemo, useState } from 'react';
import { useMatrixClient } from '../../hooks/useMatrixClient';
import { GuestAdminApi, GuestsInfo, createGuestAdminApi } from './guestAdminApi';

const REFRESH_MS = 10_000;

export type GuestAdmin = {
  info?: GuestsInfo;
  failed: boolean;
  // Runs one change and shows the list as it is after it. Rejects when the change fails.
  act: (change: (api: GuestAdminApi) => Promise<void>) => Promise<void>;
};

// Codes, requests and guests, looked up again every few seconds while the Admin page is open:
// someone may be waiting at the door.
export const useGuestAdmin = (): GuestAdmin => {
  const mx = useMatrixClient();
  const api = useMemo(() => createGuestAdminApi(() => mx.getAccessToken()), [mx]);
  const [info, setInfo] = useState<GuestsInfo>();
  const [failed, setFailed] = useState(false);

  const refresh = useCallback(async () => {
    try {
      setInfo(await api.list());
      setFailed(false);
    } catch {
      setFailed(true);
    }
  }, [api]);

  useEffect(() => {
    refresh();
    const timer = window.setInterval(() => {
      if (document.visibilityState === 'visible') refresh();
    }, REFRESH_MS);
    return () => window.clearInterval(timer);
  }, [refresh]);

  const act = useCallback(
    async (change: (api: GuestAdminApi) => Promise<void>) => {
      try {
        await change(api);
      } finally {
        await refresh();
      }
    },
    [api, refresh]
  );

  return { info, failed, act };
};
