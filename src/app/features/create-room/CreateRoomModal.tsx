import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAllJoinedRoomsSet, useGetRoom } from '../../hooks/useGetRoom';
import { useRoomNavigate } from '../../hooks/useRoomNavigate';
import { SpaceProvider } from '../../hooks/useSpace';
import { getSpaceRoomPath } from '../../pages/pathUtils';
import { CreateRoomForm } from './CreateRoom';
import { newRoomTitle } from './RoomFormActions';
import { SpaceRoomForm } from '../space-rooms/SpaceRoomForm';
import { ForgeDialog } from '../forge-theme/ForgeDialog';
import { tr } from '../translation/tr';
import {
  useCloseCreateRoomModal,
  useCreateRoomModalState,
} from '../../state/hooks/createRoomModal';
import { CreateRoomModalState } from '../../state/createRoomModal';
import { CreateRoomType } from '../../components/create-room/types';
import * as css from './createRoom.css';

function CreateRoomModal({ state }: { state: CreateRoomModalState }) {
  const [type, setType] = useState(state.type ?? CreateRoomType.TextRoom);
  const closeDialog = useCloseCreateRoomModal();
  const navigate = useNavigate();
  const { navigateRoom } = useRoomNavigate();
  const getRoom = useGetRoom(useAllJoinedRoomsSet());
  const space = state.spaceId ? getRoom(state.spaceId) : undefined;

  const handleCreate = (roomId: string) => {
    closeDialog();
    // The new room's parent may not have arrived in sync yet.
    if (space) navigate(getSpaceRoomPath(space.roomId, roomId));
    else navigateRoom(roomId);
  };

  const formProps = { type, onTypeChange: setType, onCreate: handleCreate, onCancel: closeDialog };
  return (
    <SpaceProvider value={space ?? null}>
      <ForgeDialog
        title={
          <>
            {newRoomTitle(type)}
            {space && (
              <span className={css.Space} title={space.name}>
                {' '}
                {tr('create_room.in_space', 'in {{space}}', { space: space.name })}
              </span>
            )}
          </>
        }
        onClose={closeDialog}
        classNames={space ? { panel: css.Panel } : undefined}
        size="md"
      >
        {space ? <SpaceRoomForm space={space} {...formProps} /> : <CreateRoomForm {...formProps} />}
      </ForgeDialog>
    </SpaceProvider>
  );
}

export function CreateRoomModalRenderer() {
  const state = useCreateRoomModalState();

  if (!state) return null;
  return <CreateRoomModal state={state} />;
}
