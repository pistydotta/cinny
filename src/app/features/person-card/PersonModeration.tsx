import React, { useCallback, useEffect, useState } from 'react';
import classNames from 'classnames';
import type { Room } from 'matrix-js-sdk/lib/models/room';
import {
  Box,
  Button,
  color,
  Icon,
  Icons,
  IconSrc,
  Input,
  Line,
  MenuItem,
  Spinner,
  Text,
} from 'folds';
import { useMatrixClient } from '../../hooks/useMatrixClient';
import { AsyncStatus, useAsyncCallback } from '../../hooks/useAsyncCallback';
import { useMembership } from '../../hooks/useMembership';
import { usePowerLevels } from '../../hooks/usePowerLevels';
import { useRoomCreators } from '../../hooks/useRoomCreators';
import { useRoomPermissions } from '../../hooks/useRoomPermissions';
import { useMemberPowerCompare } from '../../hooks/useMemberPowerCompare';
import { useSetting } from '../../state/hooks/settings';
import { settingsAtom } from '../../state/settings';
import { timeDayMonYear } from '../../utils/time';
import { Membership } from '../../../types/matrix/room';
import { BreakWord } from '../../styles/Text.css';
import { useCallMembers, useCallSession } from '../../hooks/useCall';
import { CallBlockNotice } from '../call-kick/CallBlockNotice';
import { CallKickConfirm } from '../call-kick/CallKickConfirm';
import { uniqueCallUserIds } from '../room-nav/callMembers';
import { useRoleServer } from '../server-roles/useRoleServer';
import { tr } from '../translation/tr';
import type { PersonCardMode } from './PersonCard';
import { personName } from './PersonHeader';
import * as css from './personCard.css';

// Who may do what to this person in this room. The same checks the profile card always had;
// useRoomCreators reads m.room.create, since from room version 12 creators aren't in power_levels.
export const usePersonPowers = (room: Room, userId: string) => {
  const mx = useMatrixClient();
  const powerLevels = usePowerLevels(room);
  const creators = useRoomCreators(room);
  const permissions = useRoomPermissions(creators, powerLevels);
  const { hasMorePower } = useMemberPowerCompare(creators, powerLevels);
  const me = mx.getSafeUserId();
  const membership = useMembership(room, userId);
  const canKickUser = permissions.action('kick', me) && hasMorePower(me, userId);
  const canBanUser = permissions.action('ban', me) && hasMorePower(me, userId);
  return {
    creator: creators.has(userId),
    membership,
    canKickUser,
    canUnban: permissions.action('ban', me),
    canKick: canKickUser && membership === Membership.Join,
    canBan: canBanUser && membership !== Membership.Ban,
    canInvite: permissions.action('invite', me) && membership === Membership.Leave,
  };
};

const errorText = (state: { status: AsyncStatus; error?: unknown }) =>
  state.status === AsyncStatus.Error && state.error instanceof Error ? (
    <Text size="T200" className={BreakWord} style={{ color: color.Critical.Main }}>
      {state.error.message}
    </Text>
  ) : null;

// Why the person isn't here (banned, kicked) or is only invited, with the undo when allowed.
function MembershipNotice({ room, userId }: { room: Room; userId: string }) {
  const mx = useMatrixClient();
  const [dateFormat] = useSetting(settingsAtom, 'dateFormatString');
  const { membership, canUnban, canKickUser } = usePersonPowers(room, userId);
  const event = room.getMember(userId)?.events.member;
  const [undoState, undo] = useAsyncCallback<unknown, Error, []>(
    useCallback(
      () =>
        membership === Membership.Ban
          ? mx.unban(room.roomId, userId)
          : mx.kick(room.roomId, userId),
      [mx, room, userId, membership]
    )
  );

  if (!event) return null;
  const sender = event.getSender();
  const by = sender ? personName(room, sender) : '?';
  const { reason } = event.getContent() as { reason?: string };
  const date = timeDayMonYear(event.getTs(), dateFormat);
  let line: string;
  let undoLabel: string | undefined;
  if (membership === Membership.Ban) {
    line = tr('person_card.banned_by', 'Banned by {{by}} on {{date}}', { by, date });
    if (canUnban) undoLabel = tr('person_card.unban', 'Unban');
  } else if (membership === Membership.Invite) {
    line = tr('person_card.invited_by', 'Invited by {{by}} on {{date}}', { by, date });
    if (canKickUser) undoLabel = tr('person_card.cancel_invite', 'Cancel invite');
  } else if (membership === Membership.Leave && sender !== userId) {
    line = tr('person_card.kicked_by', 'Kicked by {{by}} on {{date}}', { by, date });
  } else return null;

  const busy = undoState.status === AsyncStatus.Loading;
  return (
    <>
      <Box direction="Column" className={css.Section} gap="100">
        <Text size="T200" className={classNames(css.Notice, BreakWord)}>
          {line}
          {reason ? ` · ${reason}` : ''}
        </Text>
        {errorText(undoState)}
      </Box>
      {undoLabel && (
        <Box direction="Column" className={css.Rows}>
          <MenuItem
            size="300"
            radii="300"
            variant="Surface"
            fill="None"
            disabled={busy}
            before={busy ? <Spinner size="100" /> : <Icon size="100" src={Icons.ArrowGoLeft} />}
            onClick={() => undo()}
          >
            <Text size="T300">{undoLabel}</Text>
          </MenuItem>
        </Box>
      )}
    </>
  );
}

// Out of this call, this private room or the whole server; or banned from this room or server.
type Danger = 'call' | 'room' | 'server' | 'ban';

const invitedOnly = (room: Room): boolean => ['invite', 'knock'].includes(room.getJoinRule());

const confirmText = (kind: Danger, room: Room, name: string): string => {
  const values = { name, room: room.name };
  if (kind === 'ban') {
    return tr(
      'person_card.ban_confirm',
      'Ban {{name}} from {{room}}? They can only come back if someone unbans them.',
      values
    );
  }
  if (kind === 'server') {
    return invitedOnly(room)
      ? tr(
          'person_card.kick_server_confirm',
          'Kick {{name}} from the server {{room}}? They leave all its rooms and need a new invite to come back.',
          values
        )
      : tr(
          'person_card.kick_open_server_confirm',
          'Kick {{name}} from the server {{room}}? They leave all its rooms, but anyone can join it again.',
          values
        );
  }
  return invitedOnly(room)
    ? tr(
        'person_card.remove_confirm',
        'Remove {{name}} from {{room}}? They need a new invite to come back.',
        values
      )
    : tr(
        'person_card.remove_open_confirm',
        'Remove {{name}} from {{room}}? Anyone can join it again.',
        values
      );
};

// The confirm in place of the rows: the question, the optional reason, Cancel and the action.
// `room` is the space when the action is about the server.
function DangerConfirm({
  room,
  name,
  userId,
  kind,
  onCancel,
  onDone,
}: {
  room: Room;
  name: string;
  userId: string;
  kind: Exclude<Danger, 'call'>;
  onCancel: () => void;
  onDone: () => void;
}) {
  const mx = useMatrixClient();
  const [reason, setReason] = useState('');
  const [state, run] = useAsyncCallback<unknown, Error, []>(
    useCallback(async () => {
      const why = reason.trim() || undefined;
      if (kind === 'ban') await mx.ban(room.roomId, userId, why);
      else await mx.kick(room.roomId, userId, why);
      onDone();
    }, [mx, room, userId, kind, reason, onDone])
  );
  const busy = state.status === AsyncStatus.Loading;
  return (
    <Box
      as="form"
      direction="Column"
      gap="200"
      className={css.Confirm}
      onSubmit={(evt: React.FormEvent) => {
        evt.preventDefault();
        if (!busy) run();
      }}
    >
      <Text size="T300" className={BreakWord}>
        {confirmText(kind, room, name)}
      </Text>
      <Input
        size="300"
        radii="300"
        variant="Background"
        autoFocus
        value={reason}
        disabled={busy}
        placeholder={tr('person_card.reason', 'Reason (optional)')}
        aria-label={tr('profile.reason', 'Reason')}
        onChange={(evt) => setReason(evt.currentTarget.value)}
      />
      {errorText(state)}
      <Box gap="200" justifyContent="End">
        <Button
          type="button"
          size="300"
          className={css.TouchRow}
          radii="300"
          variant="Secondary"
          fill="Soft"
          outlined
          disabled={busy}
          onClick={onCancel}
        >
          <Text size="B300">{tr('call_member.cancel', 'Cancel')}</Text>
        </Button>
        <Button
          type="submit"
          size="300"
          className={css.TouchRow}
          radii="300"
          variant="Critical"
          fill="None"
          outlined
          disabled={busy}
          before={busy && <Spinner size="100" variant="Critical" />}
        >
          <Text size="B300">
            {kind === 'ban' && tr('profile.ban', 'Ban')}
            {kind === 'room' && tr('person_card.remove_do', 'Remove')}
            {kind === 'server' && tr('profile.kick', 'Kick')}
          </Text>
        </Button>
      </Box>
    </Box>
  );
}

function DangerRow({
  icon,
  label,
  onClick,
}: {
  icon: IconSrc;
  label: string;
  onClick: () => void;
}) {
  return (
    <MenuItem
      size="300"
      radii="300"
      variant="Critical"
      fill="None"
      className={classNames(css.Danger, css.TouchRow)}
      before={<Icon size="100" src={icon} />}
      onClick={onClick}
    >
      <Text size="T300">{label}</Text>
    </MenuItem>
  );
}

// Last on the card: invite back, then in red, each behind a confirm, the ways out from the
// smallest to the largest: this call, this private room, the whole server, and the ban.
// An open room has no way out of its own: it follows the server, which would put them back.
export function PersonModeration({
  room,
  userId,
  mode,
  onClose,
}: {
  room: Room;
  userId: string;
  mode: PersonCardMode;
  onClose: () => void;
}) {
  const mx = useMatrixClient();
  const { canKick, canBan, canInvite, membership } = usePersonPowers(room, userId);
  const parentId = useRoleServer();
  const parent = parentId ? mx.getRoom(parentId) : null;
  const server = room.isSpaceRoom() ? room : parent;
  const serverPowers = usePersonPowers(server ?? room, userId);
  const inCall = uniqueCallUserIds(useCallMembers(useCallSession(room))).includes(userId);

  const canKickCall = canKick && inCall;
  const canRemove =
    mode === 'profile' && canKick && !room.isSpaceRoom() && (invitedOnly(room) || !parentId);
  // The app loads a room's members when you open it, and the server's may not be here yet.
  const [, setServerLoaded] = useState(false);
  useEffect(() => {
    let current = true;
    server
      ?.loadMembersIfNeeded()
      .then(() => current && setServerLoaded(true))
      .catch(() => undefined);
    return () => {
      current = false;
    };
  }, [server]);
  const canKickServer =
    mode === 'profile' &&
    serverPowers.canKickUser &&
    server?.getMember(userId)?.membership === Membership.Join;

  const event = room.getMember(userId)?.events.member;
  const notice =
    !!event &&
    (membership === Membership.Ban ||
      membership === Membership.Invite ||
      (membership === Membership.Leave && event.getSender() !== userId));
  const [confirming, setConfirming] = useState<Danger>();
  const [inviteState, invite] = useAsyncCallback<unknown, Error, []>(
    useCallback(() => mx.invite(room.roomId, userId), [mx, room, userId])
  );
  const inviting = inviteState.status === AsyncStatus.Loading;
  const cancel = () => setConfirming(undefined);

  if (!notice && !canInvite && !canKick && !canKickServer && !canBan) return null;
  if (confirming) {
    return (
      <>
        <Line size="300" />
        {confirming === 'call' ? (
          <CallKickConfirm room={room} userId={userId} onCancel={cancel} onDone={onClose} />
        ) : (
          <DangerConfirm
            room={confirming === 'server' && server ? server : room}
            name={personName(room, userId)}
            userId={userId}
            kind={confirming}
            onCancel={cancel}
            onDone={onClose}
          />
        )}
      </>
    );
  }
  return (
    <>
      <Line size="300" />
      <MembershipNotice room={room} userId={userId} />
      {canKick && !room.isSpaceRoom() && <CallBlockNotice room={room} userId={userId} />}
      <Box direction="Column" className={css.Rows}>
        {canInvite && (
          <MenuItem
            size="300"
            radii="300"
            variant="Surface"
            fill="None"
            className={css.TouchRow}
            disabled={inviting}
            before={inviting ? <Spinner size="100" /> : <Icon size="100" src={Icons.ArrowRight} />}
            onClick={() => invite()}
          >
            <Text size="T300">{tr('person_card.invite_back', 'Invite back')}</Text>
          </MenuItem>
        )}
        {canInvite && <Box className={css.Section}>{errorText(inviteState)}</Box>}
        {canKickCall && (
          <DangerRow
            icon={Icons.PhoneDown}
            label={tr('call_kick.row', 'Kick from call…')}
            onClick={() => setConfirming('call')}
          />
        )}
        {canRemove && (
          <DangerRow
            icon={Icons.ArrowGoLeft}
            label={tr('person_card.remove', 'Remove from room…')}
            onClick={() => setConfirming('room')}
          />
        )}
        {canKickServer && (
          <DangerRow
            icon={Icons.ArrowGoLeft}
            label={tr('person_card.kick_server', 'Kick from server…')}
            onClick={() => setConfirming('server')}
          />
        )}
        {canBan && (
          <DangerRow
            icon={Icons.Prohibited}
            label={
              room.isSpaceRoom()
                ? tr('person_card.ban_server', 'Ban from server…')
                : tr('person_card.ban_room', 'Ban from room…')
            }
            onClick={() => setConfirming('ban')}
          />
        )}
      </Box>
    </>
  );
}
