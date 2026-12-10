import React, { useState } from 'react';
import { Icon, Icons, MenuItem, Spinner, Text } from 'folds';
import { useMatrixClient } from '../../hooks/useMatrixClient';
import { getMxIdServer } from '../../utils/matrix';
import { useFriends, useFriendsApi } from './useFriends';
import { getFriendStatus } from './friendStatus';
import { sendErrorMessage } from './addFriendMessages';
import { tr } from '../translation/tr';

// The add / accept friend row on a person's card (features/person-card). Hidden for friends, yourself and
// users of other servers, who can't be added.
export function FriendCardButton({ userId }: { userId: string }) {
  const mx = useMatrixClient();
  const api = useFriendsApi();
  const { lists, refresh } = useFriends();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string>();

  const myUserId = mx.getSafeUserId();
  const status = getFriendStatus(lists, userId);
  if (
    userId === myUserId ||
    getMxIdServer(userId) !== getMxIdServer(myUserId) ||
    status === 'unknown' ||
    status === 'friend'
  ) {
    return null;
  }

  const handleClick = async () => {
    setBusy(true);
    setError(undefined);
    try {
      if (status === 'incoming') await api.accept(userId);
      else await api.sendRequest(userId);
    } catch (e) {
      setError(sendErrorMessage(e, userId));
    } finally {
      await refresh();
      setBusy(false);
    }
  };

  const requested = status === 'outgoing';
  return (
    <MenuItem
      size="300"
      radii="300"
      variant="Surface"
      fill="None"
      disabled={busy || requested}
      title={error}
      before={
        busy ? (
          <Spinner size="100" />
        ) : (
          <Icon size="100" src={requested ? Icons.Check : Icons.UserPlus} />
        )
      }
      onClick={handleClick}
    >
      <Text size="T300">
        {error
          ? tr('common.try_again', 'Try again')
          : {
              incoming: tr('friends.accept_friend', 'Accept friend'),
              outgoing: tr('friends.requested', 'Requested'),
              none: tr('friends.add_friend', 'Add friend'),
            }[status]}
      </Text>
    </MenuItem>
  );
}
