import React, { useState } from 'react';
import classNames from 'classnames';
import { ArrowDownLeft, ArrowUpRight, Check } from 'lucide-react';
import { Button, Spinner, Text } from 'folds';
import { useMatrixClient } from '../../hooks/useMatrixClient';
import { ListRow } from '../forge-theme/ListPanel';
import { FriendsApiError } from './friendsApi';
import { useFriends, useFriendsApi } from './useFriends';
import { friendDisplayName } from './userDisplay';
import { FriendAvatar } from './FriendAvatar';
import { tr } from '../translation/tr';
import * as css from './friends.css';

const pendingErrorMessage = (error: unknown): string => {
  if (error instanceof FriendsApiError && error.code === 'no_request') {
    return tr('friends.error.no_request', 'This request no longer exists');
  }
  return tr('friends.error.update_failed', "Couldn't update the request, try again");
};

type Action = 'accept' | 'remove';

type PendingRowProps = {
  userId: string;
  direction: 'incoming' | 'outgoing';
};

// A friend request, answered in the row: accept or decline one you got, cancel one you sent.
export function PendingRow({ userId, direction }: PendingRowProps) {
  const mx = useMatrixClient();
  const api = useFriendsApi();
  const { refresh } = useFriends();
  const [inFlight, setInFlight] = useState<Action>();
  const [errorMessage, setErrorMessage] = useState<string>();
  const name = friendDisplayName(mx, userId);

  const run = async (action: Action) => {
    setInFlight(action);
    setErrorMessage(undefined);
    try {
      if (action === 'accept') await api.accept(userId);
      else await api.remove(userId);
    } catch (e) {
      setErrorMessage(pendingErrorMessage(e));
    } finally {
      await refresh();
      setInFlight(undefined);
    }
  };

  const Direction = direction === 'incoming' ? ArrowDownLeft : ArrowUpRight;
  const busy = inFlight !== undefined;
  const spinner = <Spinner size="100" variant="Secondary" />;

  return (
    <ListRow className={css.Wrap} role="group" aria-label={name}>
      <FriendAvatar large userId={userId} />
      <span className={classNames(css.Who, css.WrapWho)}>
        <span className={css.Identity}>
          <span className={css.Name} title={name}>
            {name}
          </span>
          <span className={css.UserId}>{userId}</span>
        </span>
        <span className={css.Activity}>
          <Direction size={15} aria-hidden />
          <span className={css.Detail}>
            {direction === 'incoming'
              ? tr('friends.wants_to_be', 'Incoming request')
              : tr('friends.outgoing_request', 'Outgoing request')}
          </span>
        </span>
      </span>
      <span className={css.Actions}>
        {direction === 'incoming' ? (
          <>
            <Button
              size="300"
              variant="Primary"
              fill="Solid"
              radii="300"
              disabled={busy}
              before={inFlight === 'accept' ? spinner : <Check size={16} aria-hidden />}
              onClick={() => run('accept')}
            >
              <Text size="B300">{tr('friends.accept', 'Accept')}</Text>
            </Button>
            <Button
              size="300"
              variant="Secondary"
              fill="Soft"
              outlined
              radii="300"
              disabled={busy}
              before={inFlight === 'remove' && spinner}
              onClick={() => run('remove')}
            >
              <Text size="B300">{tr('friends.decline', 'Decline')}</Text>
            </Button>
          </>
        ) : (
          <Button
            size="300"
            variant="Secondary"
            fill="Soft"
            outlined
            radii="300"
            disabled={busy}
            before={inFlight === 'remove' && spinner}
            onClick={() => run('remove')}
          >
            <Text size="B300">{tr('friends.cancel_request', 'Cancel request')}</Text>
          </Button>
        )}
      </span>
      {errorMessage && (
        <p className={css.RowError} role="alert">
          {errorMessage}
        </p>
      )}
    </ListRow>
  );
}
