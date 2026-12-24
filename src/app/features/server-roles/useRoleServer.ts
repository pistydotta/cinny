import { useAtomValue } from 'jotai';
import type { Room } from 'matrix-js-sdk/lib/models/room';
import { useRoom } from '../../hooks/useRoom';
import { getStateEvents } from '../../utils/room';
import { StateEvent } from '../../../types/matrix/room';
import { roomToParentsAtom } from '../../state/room/roomToParents';
import { roleServerId } from './roles';

// The server (space) this room belongs to, if any.
export const roleServerOf = (room: Room, parents: Map<string, Set<string>>) => {
  if (room.isSpaceRoom()) return undefined;
  return roleServerId(
    getStateEvents(room, StateEvent.SpaceParent).map((event) => ({
      id: event.getStateKey(),
      via: event.getContent().via,
      canonical: event.getContent().canonical,
    })),
    parents.get(room.roomId)
  );
};

export const useRoleServer = () => roleServerOf(useRoom(), useAtomValue(roomToParentsAtom));
