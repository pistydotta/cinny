import {
  RoomNotificationMode,
  RoomsNotificationPreferences,
  getRoomNotificationMode,
} from '../../../hooks/useRoomsNotificationPreferences';

export type RoomOverride = { roomId: string; name: string; mode: RoomNotificationMode };

// The rooms you're in whose notifications differ from the rules above, by name. Rooms you left
// keep their rule on the server, but there's nothing to change about them here.
export const roomOverrides = (
  preferences: RoomsNotificationPreferences,
  joined: { roomId: string; name: string }[]
): RoomOverride[] =>
  joined
    .map((room) => ({ ...room, mode: getRoomNotificationMode(preferences, room.roomId) }))
    .filter((room) => room.mode !== RoomNotificationMode.Unset)
    .sort((a, b) => a.name.localeCompare(b.name, undefined, { sensitivity: 'base' }));
