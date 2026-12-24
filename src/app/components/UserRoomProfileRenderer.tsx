import React from 'react';
import { Menu, PopOut } from 'folds';
import FocusTrap from 'focus-trap-react';
import { useCloseUserRoomProfile, useUserRoomProfileState } from '../state/hooks/userRoomProfile';
import { UserRoomProfileState } from '../state/userRoomProfile';
import { useAllJoinedRoomsSet, useGetRoom } from '../hooks/useGetRoom';
import { stopPropagation } from '../utils/keyboard';
import { SpaceProvider } from '../hooks/useSpace';
import { VoiceMemberPopover } from '../features/call/VoiceMemberPopover';
import { PersonCard } from '../features/person-card/PersonCard';
import { PERSON_CARD_WIDTH } from '../features/person-card/personCard.css';
import { useCardAnchor } from '../features/person-card/useCardAnchor';
import { RoomProvider } from '../hooks/useRoom';

function UserRoomProfileContextMenu({ state }: { state: UserRoomProfileState }) {
  const { roomId, spaceId, userId, cords, position } = state;
  const allJoinedRooms = useAllJoinedRoomsSet();
  const getRoom = useGetRoom(allJoinedRooms);
  const room = getRoom(roomId);
  const space = spaceId ? getRoom(spaceId) : undefined;

  const close = useCloseUserRoomProfile();
  const { anchor, cardRef } = useCardAnchor(cords);

  if (!room) return null;
  if (state.compact)
    return (
      <VoiceMemberPopover anchor={cords} position={position ?? 'Right'} onClose={close}>
        <RoomProvider value={room}>
          <PersonCard userId={userId} mode="call" onClose={close} />
        </RoomProvider>
      </VoiceMemberPopover>
    );

  return (
    <PopOut
      anchor={anchor}
      position={position ?? 'Top'}
      align="Start"
      content={
        <FocusTrap
          focusTrapOptions={{
            initialFocus: false,
            onDeactivate: close,
            clickOutsideDeactivates: true,
            escapeDeactivates: stopPropagation,
          }}
        >
          <Menu ref={cardRef} style={{ width: PERSON_CARD_WIDTH, maxWidth: 'calc(100vw - 16px)' }}>
            <SpaceProvider value={space ?? null}>
              <RoomProvider value={room}>
                <PersonCard userId={userId} mode="profile" onClose={close} />
              </RoomProvider>
            </SpaceProvider>
          </Menu>
        </FocusTrap>
      }
    />
  );
}

export function UserRoomProfileRenderer() {
  const state = useUserRoomProfileState();

  if (!state) return null;
  return <UserRoomProfileContextMenu state={state} />;
}
