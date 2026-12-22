import { useAtomValue } from 'jotai';
import { useRoom } from '../../hooks/useRoom';
import { getStateEvents } from '../../utils/room';
import { StateEvent } from '../../../types/matrix/room';
import { roomToParentsAtom } from '../../state/room/roomToParents';
import { roleServerId } from './roles';

export function useRoleServer() {
  const room = useRoom();
  const parents = useAtomValue(roomToParentsAtom);
  if (room.isSpaceRoom()) return undefined;
  return roleServerId(
    getStateEvents(room, StateEvent.SpaceParent).map((event) => ({
      id: event.getStateKey(),
      via: event.getContent().via,
      canonical: event.getContent().canonical,
    })),
    parents.get(room.roomId)
  );
}
