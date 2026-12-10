import React, { useEffect, useRef, useState } from 'react';
import { useAtomValue } from 'jotai';
import { Icon, IconButton, Icons } from 'folds';
import { ToastCard } from '../../../components/toast/ToastCard';
import { useMatrixClient } from '../../../hooks/useMatrixClient';
import { friendDisplayName } from '../../friends/userDisplay';
import { tr } from '../../translation/tr';
import { gameButton } from '../ui/gameUi.css';
import { arrivedInvites, GameInvite, inviteGameName, inviteKey } from './gameInvites';
import { gameInvitesAtom, useAnswerInvite } from './useGameInvites';
import { InviterFace } from './InviteList';

// Long enough to read and reach for Join; the invite stays on the Games page after.
const SHOWN_MS = 12_000;
const MAX_SHOWN = 3;

function InviteToast({ invite, onDone }: { invite: GameInvite; onDone: () => void }) {
  const mx = useMatrixClient();
  const { accept } = useAnswerInvite();
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const id = window.setTimeout(onDone, SHOWN_MS);
    return () => window.clearTimeout(id);
  }, [onDone]);

  const join = async () => {
    setBusy(true);
    try {
      await accept(invite);
    } catch {
      // The Games page shows the row, and its error, if the seat is gone.
    }
    onDone();
  };

  return (
    <ToastCard
      icon={<InviterFace userId={invite.from} />}
      text={tr('game_invites.toast', '{{name}} invited you to {{game}}', {
        name: friendDisplayName(mx, invite.from),
        game: inviteGameName(invite),
      })}
      actions={
        <>
          <button
            type="button"
            className={gameButton({ variant: 'primary', size: 'sm' })}
            disabled={busy}
            onClick={join}
          >
            {tr('home.table_join', 'Join')}
          </button>
          <IconButton
            size="300"
            radii="300"
            variant="Surface"
            fill="None"
            onClick={onDone}
            aria-label={tr('common.close', 'Close')}
          >
            <Icon size="50" src={Icons.Cross} />
          </IconButton>
        </>
      }
    />
  );
}

// Mount once, beside the invite poller: a new invite shows in the corner on any screen.
export function InviteToasts() {
  const invites = useAtomValue(gameInvitesAtom);
  const previous = useRef<GameInvite[]>();
  const [shown, setShown] = useState<GameInvite[]>([]);

  useEffect(() => {
    if (!invites) return;
    const arrived = arrivedInvites(previous.current, invites);
    previous.current = invites;
    if (arrived.length) setShown((list) => [...arrived, ...list].slice(0, MAX_SHOWN));
  }, [invites]);

  return (
    <>
      {shown.map((invite) => {
        const key = `${inviteKey(invite)}@${invite.at}`;
        return (
          <InviteToast
            key={key}
            invite={invite}
            onDone={() => setShown((list) => list.filter((i) => `${inviteKey(i)}@${i.at}` !== key))}
          />
        );
      })}
    </>
  );
}
