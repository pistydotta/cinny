import React, { useCallback, useState } from 'react';
import classNames from 'classnames';
import type { Room } from 'matrix-js-sdk/lib/models/room';
import { Box, Button, color, Icon, Icons, Input, Line, MenuItem, Spinner, Text } from 'folds';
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
import { tr } from '../translation/tr';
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

type Danger = 'kick' | 'ban';

// The confirm in place of the rows: the question, the optional reason, Cancel and the action.
function DangerConfirm({
  room,
  userId,
  kind,
  onCancel,
  onDone,
}: {
  room: Room;
  userId: string;
  kind: Danger;
  onCancel: () => void;
  onDone: () => void;
}) {
  const mx = useMatrixClient();
  const [reason, setReason] = useState('');
  const [state, run] = useAsyncCallback<unknown, Error, []>(
    useCallback(async () => {
      const why = reason.trim() || undefined;
      if (kind === 'kick') await mx.kick(room.roomId, userId, why);
      else await mx.ban(room.roomId, userId, why);
      onDone();
    }, [mx, room, userId, kind, reason, onDone])
  );
  const busy = state.status === AsyncStatus.Loading;
  const values = { name: personName(room, userId), room: room.name };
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
        {kind === 'kick'
          ? tr('person_card.kick_confirm', 'Kick {{name}} from {{room}}?', values)
          : tr(
              'person_card.ban_confirm',
              'Ban {{name}} from {{room}}? They can only come back if someone unbans them.',
              values
            )}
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
          radii="300"
          variant="Critical"
          fill="None"
          outlined
          disabled={busy}
          before={busy && <Spinner size="100" variant="Critical" />}
        >
          <Text size="B300">
            {kind === 'kick' ? tr('profile.kick', 'Kick') : tr('profile.ban', 'Ban')}
          </Text>
        </Button>
      </Box>
    </Box>
  );
}

// Last on the card: invite back, then Kick… and Ban… in red, each behind a confirm.
export function PersonModeration({
  room,
  userId,
  onClose,
}: {
  room: Room;
  userId: string;
  onClose: () => void;
}) {
  const mx = useMatrixClient();
  const { canKick, canBan, canInvite, membership } = usePersonPowers(room, userId);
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

  if (!notice && !canInvite && !canKick && !canBan) return null;
  return (
    <>
      <Line size="300" />
      <MembershipNotice room={room} userId={userId} />
      {confirming ? (
        <DangerConfirm
          room={room}
          userId={userId}
          kind={confirming}
          onCancel={() => setConfirming(undefined)}
          onDone={onClose}
        />
      ) : (
        (canInvite || canKick || canBan) && (
          <Box direction="Column" className={css.Rows}>
            {canInvite && (
              <MenuItem
                size="300"
                radii="300"
                variant="Surface"
                fill="None"
                disabled={inviting}
                before={
                  inviting ? <Spinner size="100" /> : <Icon size="100" src={Icons.ArrowRight} />
                }
                onClick={() => invite()}
              >
                <Text size="T300">{tr('person_card.invite_back', 'Invite back')}</Text>
              </MenuItem>
            )}
            {canInvite && <Box className={css.Section}>{errorText(inviteState)}</Box>}
            {canKick && (
              <MenuItem
                size="300"
                radii="300"
                variant="Critical"
                fill="None"
                className={css.Danger}
                before={<Icon size="100" src={Icons.ArrowGoLeft} />}
                onClick={() => setConfirming('kick')}
              >
                <Text size="T300">{tr('person_card.kick', 'Kick…')}</Text>
              </MenuItem>
            )}
            {canBan && (
              <MenuItem
                size="300"
                radii="300"
                variant="Critical"
                fill="None"
                className={css.Danger}
                before={<Icon size="100" src={Icons.Prohibited} />}
                onClick={() => setConfirming('ban')}
              >
                <Text size="T300">{tr('person_card.ban', 'Ban…')}</Text>
              </MenuItem>
            )}
          </Box>
        )
      )}
    </>
  );
}
