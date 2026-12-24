// What the /hierarchy endpoint returns for each room (only the fields we use).
export type HierarchyRoom = {
  room_id: string;
  join_rule?: string;
  children_state: { state_key: string; content: { via?: string[] } }[];
};

export type RoomToJoin = { roomId: string; via: string[] };

// Rooms anyone in the space may join without an invite.
const OPEN_RULES = new Set(['public', 'restricted', 'knock_restricted']);

// A public room follows the space, like a Discord channel: leaving it doesn't last, and neither
// could it, since the client forgets rooms you left when the page reloads.
export const shouldSkipAutoJoin = (membership: string | undefined, attempted: boolean): boolean =>
  attempted || membership === 'join' || membership === 'ban';

// A room is tried once per page load, so a failed join isn't retried in a loop. Losing a room
// afterwards (a kick, or a leave from another device) makes it a room to try again, as a reload
// would, or it would vanish from the sidebar until one. Only a few times a minute: a room that
// keeps removing you would otherwise loop.
export const MAX_REJOINS = 3;
export const REJOIN_WINDOW_MS = 60_000;

export class JoinAttempts {
  private readonly tried = new Set<string>();

  private readonly rejoins = new Map<string, number[]>();

  has(roomId: string): boolean {
    return this.tried.has(roomId);
  }

  add(roomId: string): void {
    this.tried.add(roomId);
  }

  // Whether a room you just lost will be joined again.
  lost(roomId: string, now = Date.now()): boolean {
    const recent = (this.rejoins.get(roomId) ?? []).filter((at) => at > now - REJOIN_WINDOW_MS);
    if (recent.length >= MAX_REJOINS) {
      this.tried.add(roomId);
      return false;
    }
    this.rejoins.set(roomId, [...recent, now]);
    this.tried.delete(roomId);
    return true;
  }
}

// Rooms you can't leave, because you'd be back the next time you open the space.
export const isAlwaysJoined = (joinRule: string | undefined, inJoinedSpace: boolean): boolean =>
  inJoinedSpace && OPEN_RULES.has(joinRule ?? '');

export type AutoJoinState = {
  // Spaces whose rooms have been read this page load.
  checkedSpaces: ReadonlySet<string>;
  awaiting: ReadonlySet<string>;
};

// Whether an unjoined room is about to be joined, so there's no point offering a Join button.
export const isAwaitingAutoJoin = (
  roomId: string | undefined,
  spaceId: string,
  spaceChildren: string[],
  { checkedSpaces, awaiting }: AutoJoinState
): boolean =>
  !!roomId &&
  spaceChildren.includes(roomId) &&
  (!checkedSpaces.has(spaceId) || awaiting.has(roomId));

// What we still wait for once a space was read: the rooms to join now, and the ones already asked
// for that the sync hasn't shown yet. A room of the space that is neither (it became private, or
// you lost it on another page) is let go, or its page would wait forever.
export const awaitingAfterCheck = (
  awaiting: ReadonlySet<string>,
  spaceChildren: string[],
  toJoin: string[],
  attempted: (roomId: string) => boolean
): Set<string> =>
  new Set([
    ...[...awaiting].filter((id) => !spaceChildren.includes(id) || attempted(id)),
    ...toJoin,
  ]);

// Like entering a Discord server: every room and sub-space of the space you can join, parents
// before children (the order /hierarchy returns), with the servers the space lists for each.
export const roomsToAutoJoin = (
  rooms: HierarchyRoom[],
  spaceId: string,
  skip: (roomId: string) => boolean
): RoomToJoin[] => {
  const via = new Map<string, string[]>();
  rooms.forEach((room) =>
    room.children_state.forEach((child) => {
      if (!via.has(child.state_key)) via.set(child.state_key, child.content.via ?? []);
    })
  );

  return rooms
    .filter(
      (room) =>
        room.room_id !== spaceId &&
        OPEN_RULES.has(room.join_rule ?? '') &&
        via.has(room.room_id) &&
        !skip(room.room_id)
    )
    .map((room) => ({ roomId: room.room_id, via: via.get(room.room_id) ?? [] }));
};
