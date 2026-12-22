import React, { useState } from 'react';
import { Switch, Text, color } from 'folds';
import { StateEvent } from '../../../types/matrix/room';
import { useRoom } from '../../hooks/useRoom';
import { IPowerLevels, readPowerLevel } from '../../hooks/usePowerLevels';
import { tr } from '../translation/tr';
import * as css from '../settings/admin/accounts.css';
import { ConfirmAction } from './ConfirmAction';
import { INVITES, ServerSettings, readSettings, updateSettings } from './roles';

type Props = {
  settings: ServerSettings;
  onChange: (patch: Partial<ServerSettings>) => Promise<unknown>;
  maxLevel?: number;
  errorText?: (error: unknown) => string;
};

export function ServerControls({ settings, onChange, maxLevel = Infinity, errorText }: Props) {
  const [confirm, setConfirm] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string>();
  const save = async (patch: Partial<ServerSettings>) => {
    setSaving(true);
    setError(undefined);
    try {
      await onChange(patch);
    } catch (e) {
      setError(errorText?.(e) ?? tr('server_roles.failed', 'Could not save the server settings.'));
    } finally {
      setSaving(false);
    }
  };
  const modsLabel = tr('server_roles.delete', 'Mods can delete rooms');
  const inviteLabel = tr('server_roles.invite', 'Who can create invites');
  return (
    <div>
      <div className={css.DetailRow}>
        <div className={css.RowLabel}>
          <span className={css.Label}>{modsLabel}</span>
          <span className={css.Hint}>
            {tr(
              'server_roles.delete_hint',
              'Deletion is permanent. The owner and admins can always delete rooms.'
            )}
          </span>
        </div>
        <Switch
          variant="Primary"
          aria-label={modsLabel}
          disabled={saving || maxLevel < 100}
          value={settings.modsDeleteRooms}
          onChange={(value) => (value ? setConfirm(true) : save({ modsDeleteRooms: false }))}
        />
      </div>
      <div className={css.DetailRow}>
        <div className={css.RowLabel}>
          <span className={css.Label}>{inviteLabel}</span>
          <span className={css.Hint}>
            {tr('server_roles.invite_hint', 'Applies to new and existing server codes and links.')}
          </span>
        </div>
        <div className={css.Filter}>
          <select
            style={{ maxWidth: '100%' }}
            aria-label={inviteLabel}
            disabled={saving || maxLevel < INVITES[settings.invite]}
            value={settings.invite}
            onChange={(e) => save({ invite: e.currentTarget.value as ServerSettings['invite'] })}
          >
            <option value="everyone">{tr('server_roles.everyone', 'All members')}</option>
            <option value="mods">{tr('server_roles.mods', 'Mods and above')}</option>
            <option value="admins">{tr('server_roles.admins', 'Admins and above')}</option>
            <option value="owner" disabled={maxLevel < INVITES.owner}>
              {tr('server_roles.owner_only', 'Owner only')}
            </option>
          </select>
        </div>
      </div>
      {saving && (
        <Text role="status" size="T200">
          {tr('server_roles.saving', 'Saving…')}
        </Text>
      )}
      {error && (
        <Text role="alert" size="T300" style={{ color: color.Critical.Main }}>
          {error}
        </Text>
      )}
      {confirm && (
        <ConfirmAction
          title={tr('server_roles.allow_title', 'Allow mods to delete rooms?')}
          label={tr('server_roles.allow', 'Allow')}
          danger
          onCancel={() => setConfirm(false)}
          onConfirm={() => save({ modsDeleteRooms: true })}
        >
          <Text size="T300">
            {tr(
              'server_roles.allow_body',
              'All moderators will be able to permanently delete rooms and their history.'
            )}
          </Text>
        </ConfirmAction>
      )}
    </div>
  );
}

export function SpaceControls({
  levels,
  canEdit,
  creator,
}: {
  levels: IPowerLevels;
  canEdit: boolean;
  creator: boolean;
}) {
  const room = useRoom();
  const mx = room.client;
  const power = creator ? Infinity : readPowerLevel.user(levels, mx.getSafeUserId());
  const maxLevel = canEdit && power >= 100 ? power : -1;
  const save = async (patch: Partial<ServerSettings>) => {
    const current: IPowerLevels = await mx.getStateEvent(
      room.roomId,
      StateEvent.RoomPowerLevels,
      ''
    );
    await mx.sendStateEvent(
      room.roomId,
      StateEvent.RoomPowerLevels,
      updateSettings(current, patch),
      ''
    );
  };
  return <ServerControls settings={readSettings(levels)} maxLevel={maxLevel} onChange={save} />;
}
