import React, { useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { Icon, Icons, MenuItem, Spinner, Text } from 'folds';
import { useMatrixClient } from '../../hooks/useMatrixClient';
import { AsyncStatus, useAsyncCallback } from '../../hooks/useAsyncCallback';
import { getDirectRoomPath } from '../../pages/pathUtils';
import { tr } from '../translation/tr';
import { ensureSelfChat } from './selfChatRoom';

// The Message row on your own card: opens your chat with yourself.
export function SelfChatButton({ onOpen }: { onOpen: () => void }) {
  const mx = useMatrixClient();
  const navigate = useNavigate();

  const [state, open] = useAsyncCallback<string, Error, []>(
    useCallback(() => ensureSelfChat(mx), [mx])
  );
  const loading = state.status === AsyncStatus.Loading;

  const handleClick = () => {
    open().then((roomId) => {
      onOpen();
      navigate(getDirectRoomPath(roomId));
    });
  };

  return (
    <>
      <MenuItem
        size="300"
        radii="300"
        variant="Surface"
        fill="None"
        disabled={loading}
        before={loading ? <Spinner size="100" /> : <Icon size="100" src={Icons.Message} />}
        onClick={handleClick}
      >
        <Text size="T300">{tr('profile.message', 'Message')}</Text>
      </MenuItem>
      {state.status === AsyncStatus.Error && <Text size="T200">{state.error.message}</Text>}
    </>
  );
}
