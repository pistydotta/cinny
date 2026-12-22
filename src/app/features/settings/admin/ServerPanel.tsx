import React, { useState } from 'react';
import { Avatar, Box, Button, Checkbox, Input, Text } from 'folds';
import { Hash, Volume2 } from 'lucide-react';
import { UserAvatar } from '../../../components/user-avatar';
import {
  createServerApi,
  serverError,
  ServerDetails,
  ServerMember,
  ServerRoom,
} from '../../admin/serverApi';
import { Segmented } from '../../forge-theme/Segmented';
import { ConfirmAction } from '../../server-roles/ConfirmAction';
import { ServerControls } from '../../server-roles/ServerControls';
import { demotionCopy, removedRole, Role, ROLES } from '../../server-roles/roles';
import { tr } from '../../translation/tr';
import * as css from './accounts.css';

type Action =
  | { kind: 'enter' }
  | { kind: 'leave' }
  | { kind: 'rename'; room?: ServerRoom }
  | { kind: 'delete'; room: ServerRoom }
  | { kind: 'role'; member: ServerMember; role: Role }
  | { kind: 'kick' | 'ban'; member: ServerMember };

type PanelProps = {
  server: ServerDetails;
  actions: ReturnType<ReturnType<typeof createServerApi>['forServer']>;
  userId: string;
  reload: () => Promise<void>;
};

const roleName = (role: ServerMember['role']) =>
  ({
    owner: tr('servers.owner', 'Owner'),
    admin: tr('power_tags.admin', 'Admin'),
    mod: tr('servers.mod', 'Mod'),
    member: tr('power_tags.member', 'Member'),
  }[role]);

function ActionDialog({
  server,
  actions,
  action,
  reload,
  close,
}: Omit<PanelProps, 'userId'> & { action: Action; close: () => void }) {
  const name = server.name || server.spaceId;
  const [value, setValue] = useState(
    action.kind === 'rename' ? action.room?.name ?? server.name : ''
  );
  const [hidden, setHidden] = useState(false);
  const props = { onCancel: close, errorText: serverError };
  const run = async (job: Promise<unknown>) => {
    await job;
    await reload();
  };
  if (action.kind === 'enter')
    return (
      <ConfirmAction
        {...props}
        title={tr('servers.enter_title', 'Join {{name}}?', { name })}
        label={tr('servers.enter', 'Join server')}
        onConfirm={() => run(actions.enter(hidden))}
      >
        <label className={css.Person} htmlFor="server-hidden">
          <Checkbox
            id="server-hidden"
            variant="Primary"
            checked={hidden}
            onClick={() => setHidden(!hidden)}
          />
          <span className={css.Label}>{tr('servers.hidden', 'Join hidden')}</span>
        </label>
        <Text size="T300">
          {tr(
            'servers.hidden_hint',
            'When hidden, you won’t appear in the member list and nobody sees you join or leave. Messages and other visible actions still show your name.'
          )}
        </Text>
      </ConfirmAction>
    );
  if (action.kind === 'leave')
    return (
      <ConfirmAction
        {...props}
        danger
        title={tr('servers.leave_title', 'Leave {{name}}?', { name })}
        label={tr('servers.leave', 'Leave')}
        onConfirm={() => run(actions.leave())}
      >
        <Text size="T300">
          {tr('servers.leave_hint', 'You will also leave every room in this server.')}
        </Text>
      </ConfirmAction>
    );
  if (action.kind === 'rename') {
    const label = action.room
      ? tr('servers.room_name', 'Room name')
      : tr('servers.server_name', 'Server name');
    return (
      <ConfirmAction
        {...props}
        title={label}
        label={tr('servers.rename', 'Rename')}
        disabled={!value.trim() || value.trim() === (action.room?.name ?? server.name)}
        onConfirm={() => run(actions.rename(value.trim(), action.room?.roomId))}
      >
        <Input
          aria-label={label}
          value={value}
          onChange={(e) => setValue(e.currentTarget.value)}
          maxLength={255}
        />
      </ConfirmAction>
    );
  }
  if (action.kind === 'delete') {
    const roomName = action.room.name || action.room.roomId;
    return (
      <ConfirmAction
        {...props}
        danger
        title={tr('room_delete.title', 'Delete room for everyone?')}
        label={tr('room_delete.action', 'Delete room')}
        disabled={value !== roomName}
        onConfirm={() => run(actions.deleteRoom(action.room.roomId))}
        errorText={() =>
          tr('room_delete.error', 'Deletion could not be completed. Retry to resume.')
        }
      >
        <Text size="T300">
          {tr(
            'room_delete.warning',
            'This permanently removes everyone from this room, blocks rejoining, and deletes its history from this server. This cannot be undone. Copies already saved on devices or other servers cannot be erased.'
          )}
        </Text>
        <Text size="T300">
          {tr('room_delete.type_name', 'Type the room name to confirm:')} <b>{roomName}</b>
        </Text>
        <Input
          aria-label={tr('room_delete.confirm_name', 'Room name confirmation')}
          value={value}
          onChange={(e) => setValue(e.currentTarget.value)}
        />
      </ConfirmAction>
    );
  }
  const { member } = action;
  const person = member.displayName || member.userId;
  if (action.kind === 'role') {
    const removed = member.role !== 'owner' && removedRole(ROLES[member.role], ROLES[action.role]);
    const copy =
      removed && demotionCopy(removed, person, name, server.rooms.filter((r) => r.inServer).length);
    return (
      <ConfirmAction
        {...props}
        danger={!!removed}
        title={
          copy ? copy.title : tr('servers.role_title', 'Change {{name}}’s role?', { name: person })
        }
        label={tr('servers.change', 'Change role')}
        onConfirm={() => run(actions.role(member.userId, action.role))}
      >
        <Text size="T300">{member.userId}</Text>
        {copy && <Text size="T300">{copy.description}</Text>}
        <Text size="T300">
          {tr('servers.new_role', 'New role in {{server}}: {{role}}', {
            server: name,
            role: roleName(action.role),
          })}
        </Text>
      </ConfirmAction>
    );
  }
  const ban = action.kind === 'ban';
  const reason = tr('servers.reason', 'Reason (optional)');
  return (
    <ConfirmAction
      {...props}
      danger
      title={
        ban
          ? tr('servers.ban_title', 'Ban {{name}}?', { name: person })
          : tr('servers.kick_title', 'Remove {{name}}?', { name: person })
      }
      label={ban ? tr('servers.ban', 'Ban') : tr('servers.kick', 'Remove')}
      onConfirm={() => run(actions.remove(action.kind, member.userId, value.trim() || undefined))}
    >
      <Text size="T300">
        {tr('servers.remove_hint', '{{user}} will be removed from {{server}} and its rooms.', {
          user: member.userId,
          server: name,
        })}
      </Text>
      {ban && (
        <Text size="T300">
          {tr('servers.ban_hint', 'They cannot return until the ban is lifted.')}
        </Text>
      )}
      <Input
        aria-label={reason}
        placeholder={reason}
        maxLength={500}
        value={value}
        onChange={(e) => setValue(e.currentTarget.value)}
      />
    </ConfirmAction>
  );
}

function RowButton({
  label,
  danger,
  onClick,
}: {
  label: string;
  danger?: boolean;
  onClick: () => void;
}) {
  return (
    <Button
      size="300"
      variant={danger ? 'Critical' : 'Secondary'}
      fill={danger ? 'None' : 'Soft'}
      outlined
      onClick={onClick}
    >
      <Text size="B300">{label}</Text>
    </Button>
  );
}

export function ServerPanel({ server, actions, reload, userId }: PanelProps) {
  const [action, setAction] = useState<Action>();
  const [section, setSection] = useState('members');
  const [expanded, setExpanded] = useState<string>();
  const joined = server.me.membership === 'join';
  const name = server.name || server.spaceId;
  const rename = tr('servers.rename', 'Rename');
  const options = [
    {
      value: 'members',
      name: tr('servers.members', 'Members ({{total}})', { total: server.members.length }),
    },
    {
      value: 'rooms',
      name: tr('servers.rooms', 'Rooms ({{total}})', { total: server.rooms.length }),
    },
    { value: 'rules', name: tr('servers.rules', 'Rules') },
  ];
  return (
    <>
      <div className={css.Person}>
        <div className={css.Who}>
          <span className={css.PersonName} title={name}>
            {name}
          </span>
          {server.owner && (
            <span className={css.Meta}>
              {tr('servers.owned_by', 'Owner: {{user}}', { user: server.owner })}
            </span>
          )}
        </div>
        <RowButton label={rename} onClick={() => setAction({ kind: 'rename' })} />
      </div>
      <Box wrap="Wrap" gap="200" alignItems="Center">
        {joined ? (
          <>
            <span className={css.Hint}>
              {server.me.hidden
                ? tr('servers.here_hidden', 'You’re here (hidden)')
                : tr('servers.here', 'You’re here')}
            </span>
            <RowButton
              danger
              label={tr('servers.leave', 'Leave')}
              onClick={() => setAction({ kind: 'leave' })}
            />
          </>
        ) : (
          <>
            <RowButton
              label={tr('servers.enter', 'Join server')}
              onClick={() => setAction({ kind: 'enter' })}
            />
            <span className={css.Hint}>
              {tr(
                'servers.quick',
                'Actions appear under your name. You won’t stay on the member list.'
              )}
            </span>
          </>
        )}
      </Box>
      <div className={css.ServerSections}>
        <Segmented label={name} options={options} value={section} onChange={setSection} />
      </div>
      {section === 'rules' && (
        <ServerControls
          settings={server.settings}
          onChange={async (patch) => {
            await actions.settings(patch);
            await reload();
          }}
          errorText={serverError}
        />
      )}
      {section === 'members' && (
        <div>
          {server.members.length === 0 && (
            <p className={css.Note}>{tr('servers.no_members', 'No visible members.')}</p>
          )}
          {server.members.map((member) => {
            const person = member.displayName || member.userId;
            const editable =
              member.userId !== userId && member.userId !== server.owner && member.role !== 'owner';
            const open = expanded === member.userId;
            return (
              <div key={member.userId} className={css.DetailRow}>
                <div className={css.ServerIdentity}>
                  <Avatar size="200">
                    <UserAvatar
                      userId={member.userId}
                      renderFallback={() => (
                        <Text size="B300">
                          {person.replace(/^@/, '').slice(0, 1).toUpperCase()}
                        </Text>
                      )}
                    />
                  </Avatar>
                  <span className={css.Who}>
                    <span title={person} className={css.Name}>
                      {person}
                    </span>
                    <span title={member.userId} className={css.Meta}>
                      {member.userId}
                    </span>
                  </span>
                </div>
                <Box gap="200" alignItems="Center" wrap="Wrap">
                  <span className={css.Value}>{roleName(member.role)}</span>
                  {editable && (
                    <Button
                      variant="Secondary"
                      fill="Soft"
                      outlined
                      size="300"
                      aria-expanded={open}
                      onClick={() => setExpanded(open ? undefined : member.userId)}
                    >
                      <Text size="B300">
                        {open ? tr('common.close', 'Close') : tr('servers.manage', 'Manage')}
                      </Text>
                    </Button>
                  )}
                </Box>
                {editable && open && (
                  <Box gap="200" wrap="Wrap" alignItems="Center" style={{ flexBasis: '100%' }}>
                    <div className={css.Filter}>
                      <select
                        style={{ maxWidth: '100%' }}
                        value={member.role}
                        aria-label={tr('servers.change', 'Change role')}
                        onChange={(e) =>
                          setAction({ kind: 'role', member, role: e.currentTarget.value as Role })
                        }
                      >
                        {Object.keys(ROLES).map((role) => (
                          <option key={role} value={role}>
                            {roleName(role as Role)}
                          </option>
                        ))}
                      </select>
                    </div>
                    <RowButton
                      danger
                      label={tr('servers.kick', 'Remove')}
                      onClick={() => setAction({ kind: 'kick', member })}
                    />
                    <RowButton
                      danger
                      label={tr('servers.ban', 'Ban')}
                      onClick={() => setAction({ kind: 'ban', member })}
                    />
                  </Box>
                )}
              </div>
            );
          })}
        </div>
      )}
      {section === 'rooms' && (
        <div>
          {server.rooms.length === 0 && (
            <p className={css.Note}>{tr('servers.no_rooms', 'No rooms yet.')}</p>
          )}
          {server.rooms.map((room) => {
            const roomName = room.name || room.roomId;
            return (
              <div key={room.roomId} className={css.DetailRow}>
                <div className={css.ServerIdentity}>
                  {room.voice ? (
                    <Volume2 size={18} aria-label={tr('servers.voice', 'Voice')} />
                  ) : (
                    <Hash size={18} aria-label={tr('servers.text', 'Text')} />
                  )}
                  <span className={css.Who}>
                    <span className={css.Name} title={roomName}>
                      {roomName}
                    </span>
                    <span className={css.Meta}>
                      {[
                        room.private && tr('servers.private', 'Private'),
                        tr('servers.members', 'Members ({{total}})', { total: room.members }),
                      ]
                        .filter(Boolean)
                        .join(' · ')}
                    </span>
                  </span>
                </div>
                {room.inServer && (
                  <Box gap="200" wrap="Wrap">
                    <RowButton label={rename} onClick={() => setAction({ kind: 'rename', room })} />
                    <RowButton
                      danger
                      label={tr('room_delete.action', 'Delete room')}
                      onClick={() => setAction({ kind: 'delete', room })}
                    />
                  </Box>
                )}
              </div>
            );
          })}
        </div>
      )}
      {action && (
        <ActionDialog
          server={server}
          action={action}
          actions={actions}
          reload={reload}
          close={() => setAction(undefined)}
        />
      )}
    </>
  );
}
