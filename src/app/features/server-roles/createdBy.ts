// Rooms in a server are created on its owner's account, so the owner keeps them for good. This
// state event, sent with the creation, names who really asked (docs/server-roles.md).
export const CREATED_BY = 'br.com.blazeroom.created_by';

export type StateEventLike = {
  getSender: () => string | undefined;
  getContent: () => Record<string, unknown>;
  getTs: () => number;
};
export type StateRoom = {
  currentState: { getStateEvents: (type: string, stateKey: string) => StateEventLike | null };
};

/** Who asked for the room, when it wasn't the account that created it. */
export const roomRequester = (room: StateRoom): string | undefined => {
  const create = room.currentState.getStateEvents('m.room.create', '');
  const createdBy = room.currentState.getStateEvents(CREATED_BY, '');
  // Someone who may send state could write this event later; only the creation's own counts.
  if (!create || !createdBy || createdBy.getSender() !== create.getSender()) return undefined;
  const userId = createdBy.getContent().user_id;
  if (typeof userId !== 'string' || !userId.startsWith('@')) return undefined;
  return userId === create.getSender() ? undefined : userId;
};

/** Who to show as the room's creator. */
export const shownCreator = (room: StateRoom): string | undefined =>
  roomRequester(room) ??
  room.currentState.getStateEvents('m.room.create', '')?.getSender() ??
  undefined;
