import React, { useId } from 'react';
import classNames from 'classnames';
import { useNavigate } from 'react-router-dom';
import { Gamepad2, Headphones, MessageSquare } from 'lucide-react';
import { useMatrixClient } from '../../hooks/useMatrixClient';
import { Presence, useUserPresence } from '../../hooks/useUserPresence';
import { AvatarPresence, PresenceBadge } from '../../components/presence';
import { getDirectCreatePath, withSearchParam } from '../../pages/pathUtils';
import { DirectCreateSearchParams } from '../../pages/paths';
import { ListRow } from '../forge-theme/ListPanel';
import { isOnline } from './presence';
import { friendDisplayName } from './userDisplay';
import { FriendAvatar } from './FriendAvatar';
import { activityLabel, seenLabel } from './friendActivity';
import { useLastSeen } from './lastSeen';
import { tr } from '../translation/tr';
import * as css from './friends.css';

type FriendRowProps = {
  userId: string;
  // The call room's name, when they're in a call in one of our rooms.
  call?: string;
  // The game's name, when they're at a table we can see.
  game?: string;
};

// One friend: the whole row opens the chat with them. Online rows say what they're doing,
// offline ones are dimmer and say when they were last seen.
export function FriendRow({ userId, call, game }: FriendRowProps) {
  const mx = useMatrixClient();
  const navigate = useNavigate();
  const detailId = useId();
  const presence = useUserPresence(userId);
  const online = isOnline(presence?.presence);
  const lastSeen = useLastSeen(userId, !online, presence?.presence);
  const name = friendDisplayName(mx, userId);

  const handleMessage = () => {
    const directSearchParam: DirectCreateSearchParams = { userId };
    navigate(withSearchParam(getDirectCreatePath(), directSearchParam));
  };

  const detail = online
    ? activityLabel(presence?.presence, call, game)
    : seenLabel(lastSeen, Date.now());

  const Activity = call ? Headphones : Gamepad2;
  return (
    <ListRow
      as="button"
      type="button"
      interactive
      className={classNames(css.FriendButton, !online && css.Offline)}
      onClick={handleMessage}
      aria-describedby={detailId}
      aria-label={tr('friends.message_name', 'Message {{name}}', { name })}
    >
      <AvatarPresence
        variant="SurfaceVariant"
        badge={
          <PresenceBadge
            presence={online && presence ? presence.presence : Presence.Offline}
            status={presence?.status}
            size="300"
          />
        }
      >
        <FriendAvatar large userId={userId} />
      </AvatarPresence>
      <span className={css.Who}>
        <span className={css.Name} title={userId}>
          {name}
        </span>
        <span className={css.Activity}>
          {online && (call || game) && <Activity size={15} aria-hidden />}
          <span id={detailId} className={css.Detail} title={detail}>
            {detail}
          </span>
        </span>
      </span>
      <MessageSquare className={css.RowIcon} size={19} aria-hidden />
    </ListRow>
  );
}
