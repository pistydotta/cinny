import React from 'react';
import { useAtomValue } from 'jotai';
import { Room } from 'matrix-js-sdk';
import { Box, Spinner } from 'folds';
import { useMatrixClient } from '../../hooks/useMatrixClient';
import { Membership } from '../../../types/matrix/room';
import { getSpaceChildren } from '../../utils/room';
import { isAwaitingAutoJoin } from './spaceAutoJoin';
import { autoJoinAtom, useAutoJoinSpaceRooms } from './useAutoJoinSpaceRooms';

// Mounted with the space's route, not its sidebar: a phone opening a room's link has no sidebar.
export function SpaceAutoJoin({ space }: { space: Room }) {
  useAutoJoinSpaceRooms(space);
  return null;
}

export const useAwaitingAutoJoin = (space: Room, roomId: string | undefined): boolean => {
  const mx = useMatrixClient();
  const state = useAtomValue(autoJoinAtom);
  // A ban is never joined again, whether or not the space was read yet.
  if (roomId && mx.getRoom(roomId)?.getMyMembership() === Membership.Ban) return false;
  return isAwaitingAutoJoin(roomId, space.roomId, getSpaceChildren(space), state);
};

export function AutoJoinWait() {
  return (
    <Box grow="Yes" alignItems="Center" justifyContent="Center">
      <Spinner variant="Secondary" size="400" />
    </Box>
  );
}
