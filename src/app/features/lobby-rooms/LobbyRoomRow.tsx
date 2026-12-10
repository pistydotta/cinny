import React, { MouseEventHandler, ReactNode, useRef } from 'react';
import { Avatar, Badge, Icon, Icons, Text } from 'folds';
import type { Room } from 'matrix-js-sdk/lib/models/room';
import { JoinRule } from 'matrix-js-sdk/lib/@types/partials';
import { IHierarchyRoom } from 'matrix-js-sdk/lib/@types/spaces';
import { RoomIcon } from '../../components/room-avatar';
import { UserAvatar } from '../../components/user-avatar';
import { LocalRoomSummaryLoader } from '../../components/RoomSummaryLoader';
import { useMatrixClient } from '../../hooks/useMatrixClient';
import { useMediaAuthentication } from '../../hooks/useMediaAuthentication';
import { useCallMembers, useCallSession } from '../../hooks/useCall';
import { HierarchyItem } from '../../hooks/useSpaceHierarchy';
import { millify } from '../../plugins/millify';
import { getMemberAvatarMxc, getMemberDisplayName } from '../../utils/room';
import { getMxIdLocalPart, mxcUrlToHttp } from '../../utils/matrix';
import { Membership } from '../../../types/matrix/room';
import { useDraggableItem } from '../lobby/DnD';
import { RoomJoinButton } from '../lobby/RoomItem';
import { ListPanel, ListRow } from '../forge-theme/ListPanel';
import { uniqueCallUserIds } from '../room-nav/callMembers';
import { tr } from '../translation/tr';
import * as css from './lobbyRooms.css';

// The second line of a room with a call: each person in it, round, with their name.
function CallLine({ room }: { room: Room }) {
  const mx = useMatrixClient();
  const useAuthentication = useMediaAuthentication();
  const userIds = uniqueCallUserIds(useCallMembers(useCallSession(room)));
  if (userIds.length === 0) return null;

  return (
    <ul className={css.Call} aria-label={tr('lobby.in_call', 'In the call')}>
      {userIds.map((userId) => {
        const name = getMemberDisplayName(room, userId) ?? getMxIdLocalPart(userId) ?? userId;
        const avatarMxc = getMemberAvatarMxc(room, userId);
        const avatarUrl = avatarMxc
          ? mxcUrlToHttp(mx, avatarMxc, useAuthentication, 48, 48) ?? undefined
          : undefined;
        return (
          <li key={userId} className={css.CallPerson}>
            <Avatar size="200" radii="Pill">
              <UserAvatar
                userId={userId}
                src={avatarUrl}
                alt=""
                renderFallback={() => <Icon size="50" src={Icons.User} filled />}
              />
            </Avatar>
            <span className={css.CallName}>{name}</span>
          </li>
        );
      })}
    </ul>
  );
}

// The rooms of a space, in one bordered panel.
export function LobbyRoomsPanel({ children }: { children: ReactNode }) {
  return <ListPanel className={css.Panel}>{children}</ListPanel>;
}

type LineProps = {
  name: string;
  dm?: boolean;
  roomType?: string;
  joinRule?: JoinRule;
  topic?: string;
  memberCount?: number;
  suggested?: boolean;
  end?: ReactNode;
};
function RoomLine({ name, dm, roomType, joinRule, topic, memberCount, suggested, end }: LineProps) {
  return (
    <>
      {dm ? (
        <Icon className={css.Kind} size="100" src={Icons.User} />
      ) : (
        <RoomIcon className={css.Kind} size="100" roomType={roomType} joinRule={joinRule} />
      )}
      <span className={css.Name} title={name}>
        {name}
      </span>
      {suggested && (
        <Badge variant="Success" fill="Soft" radii="Pill" outlined>
          <Text size="L400">{tr('lobby.suggested', 'Suggested')}</Text>
        </Badge>
      )}
      <span className={css.Topic} title={topic}>
        {topic}
      </span>
      {!!memberCount && (
        <span
          className={css.Count}
          title={tr('lobby.n_members', '{{n}} Members', { n: millify(memberCount) })}
        >
          <Icon size="50" src={Icons.User} />
          {millify(memberCount)}
        </span>
      )}
      {end}
    </>
  );
}

type LobbyRoomRowProps = {
  item: HierarchyItem;
  loading: boolean;
  error: Error | null;
  summary: IHierarchyRoom | undefined;
  dm?: boolean;
  onOpen: MouseEventHandler<HTMLElement>;
  options?: ReactNode;
  after?: ReactNode;
  dragging?: boolean;
  onDragging: (item?: HierarchyItem) => void;
  canReorder: boolean;
  getRoom: (roomId: string) => Room | undefined;
};

// A room in a space's lobby: one compact row in the rooms panel. Its icon says chat or voice,
// the member count sits on the right, and the menu shows when the row is pointed at. Whoever
// may reorder drags the whole row.
export function LobbyRoomRow({
  item,
  loading,
  error,
  summary,
  dm,
  onOpen,
  options,
  after,
  dragging,
  onDragging,
  canReorder,
  getRoom,
}: LobbyRoomRowProps) {
  const { roomId, content } = item;
  const room = getRoom(roomId);
  const joined = room?.getMyMembership() === Membership.Join;
  const rowRef = useRef<HTMLDivElement>(null);
  useDraggableItem(item, rowRef, onDragging);

  // A click anywhere on a joined room's row opens it; its own controls keep doing their thing.
  const handleClick: MouseEventHandler<HTMLDivElement> = (evt) => {
    const target = evt.target as HTMLElement;
    if (!evt.currentTarget.contains(target)) return;
    if (target.closest('button, a, input, [tabindex]')) return;
    onOpen(evt);
  };

  const menu = <span className={css.Menu}>{options}</span>;
  // A room you're not in offers to join, next to the menu (which shows only to those who can
  // edit the space when you're not in the room).
  const join = (
    <>
      <RoomJoinButton roomId={roomId} via={content.via} />
      {menu}
    </>
  );

  let line: ReactNode;
  if (room) {
    line = (
      <LocalRoomSummaryLoader room={room}>
        {(local) => (
          <RoomLine
            name={local.name}
            dm={dm}
            roomType={local.roomType}
            joinRule={local.joinRule}
            topic={local.topic}
            memberCount={local.memberCount}
            suggested={content.suggested}
            end={joined ? menu : join}
          />
        )}
      </LocalRoomSummaryLoader>
    );
  } else if (summary) {
    line = (
      <RoomLine
        name={summary.name || summary.canonical_alias || roomId}
        roomType={summary.room_type}
        joinRule={summary.join_rule}
        topic={summary.topic}
        memberCount={summary.num_joined_members}
        suggested={content.suggested}
        end={join}
      />
    );
  } else if (loading && !error) {
    line = (
      <>
        <RoomIcon className={css.Kind} size="100" />
        <span className={css.Placeholder} />
      </>
    );
  } else {
    // A room the server won't describe: with an error it may still be joinable.
    line = (
      <RoomLine
        name={tr('lobby.unknown', 'Unknown')}
        joinRule={error ? JoinRule.Restricted : JoinRule.Invite}
        topic={error ? roomId : tr('lobby.inaccessible', 'Inaccessible')}
        suggested={content.suggested}
        end={error ? join : menu}
      />
    );
  }

  return (
    <ListRow
      ref={canReorder ? rowRef : undefined}
      className={css.Row}
      interactive={joined}
      data-room-id={joined ? roomId : undefined}
      data-openable={joined}
      data-dragging={dragging}
      onClick={joined ? handleClick : undefined}
    >
      <div className={css.Line}>{line}</div>
      {joined && room && <CallLine room={room} />}
      {after}
    </ListRow>
  );
}
