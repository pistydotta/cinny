import React, { useState } from 'react';
import { Avatar, Icon, Icons } from 'folds';
import { useMatrixClient } from '../../../hooks/useMatrixClient';
import { useMediaAuthentication } from '../../../hooks/useMediaAuthentication';
import { mxcUrlToHttp } from '../../../utils/matrix';
import { ApiError } from '../../../utils/blazeroomApi';
import { UserAvatar } from '../../../components/user-avatar';
import { friendDisplayName } from '../../friends/userDisplay';
import { tr } from '../../translation/tr';
import { errorText } from '../poker/errorText';
import { gameError } from '../table-games/text';
import { gameButton } from '../ui/gameUi.css';
import { agoText } from '../liveText';
import { GameInvite, inviteDetail, inviteGameName, inviteKey } from './gameInvites';
import { useAnswerInvite } from './useGameInvites';
import * as css from './inviteList.css';

const describe = (invite: GameInvite, e: unknown) => {
  const code = e instanceof ApiError ? e.code : 'unknown';
  return invite.game === 'poker' || invite.game === 'tournament'
    ? errorText(code)
    : gameError(code);
};

export function InviterFace({ userId, size = '300' }: { userId: string; size?: '300' | '400' }) {
  const mx = useMatrixClient();
  const useAuthentication = useMediaAuthentication();
  const user = mx.getUser(userId);
  const name = friendDisplayName(mx, userId);
  const src = user?.avatarUrl
    ? mxcUrlToHttp(mx, user.avatarUrl, useAuthentication, 64, 64, 'crop') ?? undefined
    : undefined;
  return (
    <Avatar className={css.Face} size={size} radii="Pill">
      <UserAvatar
        userId={userId}
        src={src}
        alt={name}
        renderFallback={() => <Icon size="50" src={Icons.User} filled />}
      />
    </Avatar>
  );
}

function InviteRow({ invite }: { invite: GameInvite }) {
  const mx = useMatrixClient();
  const { accept, decline } = useAnswerInvite();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string>();

  const run = async (task: (i: GameInvite) => Promise<void>) => {
    setBusy(true);
    setError(undefined);
    try {
      await task(invite);
    } catch (e) {
      setError(describe(invite, e));
      setBusy(false);
    }
  };

  return (
    <>
      <div className={css.Row}>
        <InviterFace userId={invite.from} />
        <div className={css.Text}>
          <span className={css.Title}>
            <span className={css.From}>{friendDisplayName(mx, invite.from)}</span>
            {` · ${inviteGameName(invite)}`}
          </span>
          <span className={css.Detail}>
            {`${inviteDetail(invite)} · ${agoText(invite.at, Date.now())}`}
          </span>
        </div>
        <div className={css.Actions}>
          <button
            type="button"
            className={gameButton({ variant: 'secondary', size: 'sm' })}
            disabled={busy}
            onClick={() => run(decline)}
          >
            {tr('games.lobby.decline', 'Decline')}
          </button>
          <button
            type="button"
            className={gameButton({ variant: 'primary', size: 'sm' })}
            disabled={busy}
            onClick={() => run(accept)}
          >
            {busy ? tr('games.lobby.joining', 'Joining…') : tr('home.table_join', 'Join')}
          </button>
        </div>
      </div>
      {error && <p className={css.Error}>{error}</p>}
    </>
  );
}

/** The invites waiting on me, the same rows on the Games page and in every lobby. */
export function InviteList({ invites, title }: { invites: GameInvite[]; title?: string }) {
  if (invites.length === 0) return null;
  return (
    <section className={css.Section} aria-label={tr('game_invites.title', 'Invites')}>
      <h2 className={css.Header}>
        {title ?? tr('game_invites.title', 'Invites')}
        <span className={css.Count}>{invites.length}</span>
      </h2>
      <div className={css.List}>
        {invites.map((invite) => (
          <InviteRow key={`${inviteKey(invite)}@${invite.at}`} invite={invite} />
        ))}
      </div>
    </section>
  );
}
