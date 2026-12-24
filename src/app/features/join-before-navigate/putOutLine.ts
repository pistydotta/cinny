import type { Room } from 'matrix-js-sdk/lib/models/room';
import { Membership } from '../../../types/matrix/room';
import { personName } from '../person-card/PersonHeader';
import { tr } from '../translation/tr';

/**
 * What to say in a room or server I can't join by myself, because someone put me out while the
 * app was open: a ban, or a kick from one that needs an invite. Undefined when I can just join.
 */
export const putOutLine = (
  room: Room,
  myUserId: string
): { title: string; line: string } | undefined => {
  const sender = room.getMember(myUserId)?.events.member?.getSender();
  if (!sender) return undefined;
  const name = { name: personName(room, sender) };
  const server = room.isSpaceRoom();
  if (room.getMyMembership() === Membership.Ban) {
    return {
      title: server
        ? tr('put_out.banned_server', '{{name}} banned you from this server', name)
        : tr('put_out.banned', '{{name}} banned you from this room', name),
      line: tr('put_out.banned_line', 'Someone who moderates it has to lift the ban.'),
    };
  }
  if (
    room.getMyMembership() !== Membership.Leave ||
    sender === myUserId ||
    !['invite', 'knock'].includes(room.getJoinRule())
  ) {
    return undefined;
  }
  return {
    title: server
      ? tr('put_out.kicked_server', '{{name}} took you out of this server', name)
      : tr('put_out.kicked', '{{name}} took you out of this room', name),
    line: tr('put_out.kicked_line', 'You need a new invite to come back.'),
  };
};
