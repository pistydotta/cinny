import { useCallback, useEffect, useMemo } from 'react';
import { atom, useAtomValue, useSetAtom } from 'jotai';
import { useNavigate } from 'react-router-dom';
import { useMatrixClient } from '../../../hooks/useMatrixClient';
import { createLatestGate } from '../../friends/latestGate';
import { createPokerApi } from '../poker/api';
import { useLobby } from '../poker/useLobby';
import { createTableGamesApi } from '../table-games/api';
import { createGameInvitesApi, GameInvite, invitePath } from './gameInvites';

// Invites wait on a person, so they are read more often than the friends list.
const POLL_MS = 10_000;

export const gameInvitesAtom = atom<GameInvite[] | undefined>(undefined);

const beginRefresh = createLatestGate();

const useRefresh = () => {
  const mx = useMatrixClient();
  const api = useMemo(() => createGameInvitesApi(() => mx.getAccessToken()), [mx]);
  const setInvites = useSetAtom(gameInvitesAtom);
  return useCallback(async () => {
    const isLatest = beginRefresh();
    try {
      const invites = await api.list();
      if (isLatest()) setInvites(invites);
    } catch {
      // Keeps the last list; the next poll tries again.
    }
  }, [api, setInvites]);
};

// Mount once (the sidebar's Games tab). Everything else reads useGameInvites().
export const useGameInvitesPoller = (): void => {
  const refresh = useRefresh();
  useEffect(() => {
    refresh();
    const id = window.setInterval(refresh, POLL_MS);
    window.addEventListener('focus', refresh);
    return () => {
      window.clearInterval(id);
      window.removeEventListener('focus', refresh);
    };
  }, [refresh]);
};

export const useGameInvites = (): { invites?: GameInvite[]; refresh: () => Promise<void> } => {
  const invites = useAtomValue(gameInvitesAtom);
  const refresh = useRefresh();
  return { invites, refresh };
};

// Yes and no to an invite, the same for every game. Yes takes a seat where the game seats you
// from outside (card tables, poker's membership) and opens the game; FIFUMA seats you there.
export const useAnswerInvite = () => {
  const mx = useMatrixClient();
  const navigate = useNavigate();
  const { refresh } = useGameInvites();
  const { refresh: refreshPoker } = useLobby();
  const apis = useMemo(() => {
    const getToken = () => mx.getAccessToken();
    return {
      invites: createGameInvitesApi(getToken),
      poker: createPokerApi(getToken),
      tables: createTableGamesApi(getToken),
    };
  }, [mx]);

  const accept = useCallback(
    async (invite: GameInvite) => {
      if (invite.game === 'poker' || invite.game === 'tournament') {
        await apis.poker.accept(invite.id);
        await refreshPoker();
      } else if (invite.game !== 'football') {
        await apis.tables.join(invite.id);
      }
      await refresh();
      navigate(invitePath(invite));
    },
    [apis, navigate, refresh, refreshPoker]
  );

  const decline = useCallback(
    async (invite: GameInvite) => {
      await apis.invites.decline(invite);
      await Promise.all([refresh(), refreshPoker()]);
    },
    [apis, refresh, refreshPoker]
  );

  return { accept, decline };
};
