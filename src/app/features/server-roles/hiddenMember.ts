// A superadmin can be in a server without showing up (docs/server-roles.md): their own
// membership carries this flag. The Synapse module refuses it from anyone else, so it can be
// trusted. What they do (a message, a kick, a rename) still shows, in their name.
export const HIDDEN = 'br.com.blazeroom.hidden';

type ContentEvent = { getContent: () => Record<string, unknown> };
type Member = { membership?: string; events: { member?: ContentEvent } };

export const isHiddenMember = (member: Member | null | undefined): boolean =>
  member?.events.member?.getContent()[HIDDEN] === true;

/** Whether I'm the hidden one here, so nothing should tell the others I'm reading or typing. */
export const isMeHidden = (
  room: { myUserId: string; getMember: (userId: string) => Member | null } | null | undefined
): boolean => isHiddenMember(room?.getMember(room.myUserId));

export const visibleMembers = <M extends Member & { userId: string }>(members: M[]): M[] =>
  members.filter((member) => !isHiddenMember(member));

/** The room's member count without the hidden ones, or the number would give them away. */
export const visibleMemberCount = (room: {
  getJoinedMemberCount: () => number;
  getMembers: () => Member[];
}): number =>
  room.getJoinedMemberCount() -
  room.getMembers().filter((m) => m.membership === 'join' && isHiddenMember(m)).length;

/** The content of a join that keeps me hidden. */
export const hiddenJoin = () => ({ membership: 'join', [HIDDEN]: true });
