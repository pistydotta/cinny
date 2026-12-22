import { isSpaceOwner, SpaceCreation } from './spaceOwner';

export const DELETE_ROOM = 'br.com.blazeroom.delete_room';

type PowerLevels = {
  users?: Record<string, number>;
  users_default?: number;
  events?: Record<string, number>;
  state_default?: number;
};

// Who may delete a server's rooms: its owner, anyone at the server's delete-room level (admins,
// or mods when the owner allows it) and superadmins. The same rule as the API's
// (api/src/roomDeletionRoutes.js), which has the final say.
export const canDeleteRooms = (
  create: SpaceCreation | undefined,
  power: PowerLevels | undefined,
  userId: string,
  superadmin: boolean
): boolean => {
  if (create?.content.type !== 'm.space') return false;
  if (superadmin) return true;
  const owner = isSpaceOwner(create, userId);
  // From room version 12 creators have unlimited power and aren't in the power levels.
  if (owner && Number(create.content.room_version) >= 12) return true;
  const mine = Number(power?.users?.[userId] ?? power?.users_default ?? 0);
  // Deleting also unlinks the room from the server.
  if (mine < Number(power?.events?.['m.space.child'] ?? power?.state_default ?? 50)) return false;
  return owner || mine >= Number(power?.events?.[DELETE_ROOM] ?? 100);
};
