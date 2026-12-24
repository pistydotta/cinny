import React, { FormEventHandler, ReactNode, useCallback, useEffect, useState } from 'react';
import { Box, Text, Input, Button, color, Spinner } from 'folds';
import { ChevronDown, ChevronUp, Monitor, Pencil, Smartphone } from 'lucide-react';
import { CryptoApi } from 'matrix-js-sdk/lib/crypto-api';
import { IMyDevice, MatrixError } from 'matrix-js-sdk';
import { SettingTile } from '../../../components/setting-tile';
import { useMatrixClient } from '../../../hooks/useMatrixClient';
import { timeDayMonYear, timeHourMinute, today, yesterday } from '../../../utils/time';
import { BreakWord } from '../../../styles/Text.css';
import { AsyncStatus, useAsyncCallback } from '../../../hooks/useAsyncCallback';
import { SettingsRow } from '../SettingsSection';
import { looksLikePhone } from './recentDevices';
import * as css from './devices.css';
import { useSetting } from '../../../state/hooks/settings';
import { settingsAtom } from '../../../state/settings';
import { TipIconButton } from '../../tooltips/TipIconButton';
import { tr } from '../../translation/tr';

export function DeviceTilePlaceholder() {
  return (
    <SettingsRow>
      <SettingTile
        title={<span className={css.Loading} />}
        description={tr('settings.loading_devices', 'Loading devices…')}
      />
    </SettingsRow>
  );
}

function DeviceActiveTime({ ts }: { ts: number }) {
  const [hour24Clock] = useSetting(settingsAtom, 'hour24Clock');
  const [dateFormatString] = useSetting(settingsAtom, 'dateFormatString');

  return (
    <>
      {tr('settings.last_activity', 'Last used')} {today(ts) && tr('settings.today', 'today')}
      {yesterday(ts) && tr('settings.yesterday', 'yesterday')}
      {!today(ts) && !yesterday(ts) && timeDayMonYear(ts, dateFormatString)}{' '}
      {timeHourMinute(ts, hour24Clock)}
    </>
  );
}

function DeviceDetails({ device }: { device: IMyDevice }) {
  return (
    <>
      {typeof device.device_id === 'string' && (
        <Text className={BreakWord} size="T200" priority="300">
          {tr('settings.device_id', 'Device ID')}: <i>{device.device_id}</i>
        </Text>
      )}
      {typeof device.last_seen_ip === 'string' && (
        <Text className={BreakWord} size="T200" priority="300">
          {tr('settings.device_ip', 'IP address')}: <i>{device.last_seen_ip}</i>
        </Text>
      )}
    </>
  );
}

type DeviceKeyDetailsProps = {
  crypto: CryptoApi;
};
export function DeviceKeyDetails({ crypto }: DeviceKeyDetailsProps) {
  const [keysState, loadKeys] = useAsyncCallback(
    useCallback(() => {
      const keys = crypto.getOwnDeviceKeys();
      return keys;
    }, [crypto])
  );

  useEffect(() => {
    loadKeys();
  }, [loadKeys]);

  if (keysState.status === AsyncStatus.Error) return null;

  return (
    <Text className={BreakWord} size="T200" priority="300">
      {tr('settings.device_key', 'Device key')}:{' '}
      <i>{keysState.status === AsyncStatus.Success ? keysState.data.ed25519 : '…'}</i>
    </Text>
  );
}

type DeviceRenameProps = {
  device: IMyDevice;
  onCancel: () => void;
  onRename: () => void;
  refreshDeviceList: () => Promise<void>;
};
function DeviceRename({ device, onCancel, onRename, refreshDeviceList }: DeviceRenameProps) {
  const mx = useMatrixClient();

  const [renameState, rename] = useAsyncCallback<void, MatrixError, [string]>(
    useCallback(
      async (name: string) => {
        await mx.setDeviceDetails(device.device_id, { display_name: name });
        await refreshDeviceList();
      },
      [mx, device.device_id, refreshDeviceList]
    )
  );

  const renaming = renameState.status === AsyncStatus.Loading;

  useEffect(() => {
    if (renameState.status === AsyncStatus.Success) {
      onRename();
    }
  }, [renameState, onRename]);

  const handleSubmit: FormEventHandler<HTMLFormElement> = (evt) => {
    evt.preventDefault();
    if (renaming) return;

    const target = evt.target as HTMLFormElement | undefined;
    const nameInput = target?.nameInput as HTMLInputElement | undefined;
    if (!nameInput) return;
    const deviceName = nameInput.value.trim();
    if (!deviceName || deviceName === device.display_name) return;

    rename(deviceName);
  };

  return (
    <Box as="form" onSubmit={handleSubmit} direction="Column" gap="100">
      <Box gap="200">
        <Box grow="Yes" direction="Column">
          <Input
            name="nameInput"
            aria-label={tr('settings.device_name', 'Device name')}
            size="300"
            variant="Secondary"
            radii="300"
            defaultValue={device.display_name}
            autoFocus
            required
            readOnly={renaming}
          />
        </Box>
        <Box shrink="No" gap="200">
          <Button
            type="submit"
            size="300"
            variant="Primary"
            radii="300"
            fill="Solid"
            disabled={renaming}
            before={renaming && <Spinner size="100" variant="Primary" fill="Solid" />}
          >
            <Text size="B300">{tr('account_settings.save', 'Save')}</Text>
          </Button>
          <Button
            type="button"
            size="300"
            variant="Secondary"
            radii="300"
            fill="Soft"
            onClick={onCancel}
            disabled={renaming}
          >
            <Text size="B300">{tr('common.cancel', 'Cancel')}</Text>
          </Button>
        </Box>
      </Box>
      {renameState.status === AsyncStatus.Error ? (
        <Text size="T200" style={{ color: color.Critical.Main }}>
          {renameState.error.message}
        </Text>
      ) : (
        <Text size="T200">
          {tr('settings.device_name_public', 'Anyone on the network can see device names.')}
        </Text>
      )}
    </Box>
  );
}

type SignOutButtonProps = {
  onClick: () => void;
  disabled?: boolean;
};
export function SignOutButton({ onClick, disabled }: SignOutButtonProps) {
  return (
    <Button
      size="300"
      variant="Secondary"
      fill="None"
      radii="300"
      onClick={onClick}
      disabled={disabled}
    >
      <Text size="B300">{tr('settings.sign_out', 'Sign out')}</Text>
    </Button>
  );
}

type DeviceDeleteBtnProps = {
  deviceId: string;
  deleted: boolean;
  onDeleteToggle: (deviceId: string) => void;
  disabled?: boolean;
};
export function DeviceDeleteBtn({
  deviceId,
  deleted,
  onDeleteToggle,
  disabled,
}: DeviceDeleteBtnProps) {
  if (!deleted)
    return <SignOutButton onClick={() => onDeleteToggle(deviceId)} disabled={disabled} />;
  return (
    <Button
      size="300"
      variant="Critical"
      fill="None"
      radii="300"
      onClick={() => onDeleteToggle(deviceId)}
      disabled={disabled}
    >
      <Text size="B300">{tr('settings.save_bar.undo', 'Undo')}</Text>
    </Button>
  );
}

type DeviceTileProps = {
  device: IMyDevice;
  current?: boolean;
  deleted?: boolean;
  refreshDeviceList: () => Promise<void>;
  disabled?: boolean;
  options?: ReactNode;
  children?: ReactNode;
};
export function DeviceTile({
  device,
  current,
  deleted,
  refreshDeviceList,
  disabled,
  options,
  children,
}: DeviceTileProps) {
  const activeTs = device.last_seen_ts;
  const [details, setDetails] = useState(false);
  const [edit, setEdit] = useState(false);

  const handleRename = useCallback(() => {
    setEdit(false);
  }, []);

  const Symbol = looksLikePhone(device.display_name) ? Smartphone : Monitor;
  return (
    <>
      <SettingTile
        before={<Symbol className={css.Symbol} size={20} strokeWidth={1.8} aria-hidden />}
        title={device.display_name ?? device.device_id}
        description={
          <>
            {current && (
              <span className={css.ThisDevice}>{tr('settings.this_device', 'This device')}</span>
            )}
            {typeof activeTs === 'number' && <DeviceActiveTime ts={activeTs} />}
            {device.display_name && device.display_name !== device.device_id && (
              <span className={css.DeviceId}>{device.device_id}</span>
            )}
          </>
        }
        after={
          !edit && (
            <Box shrink="No" alignItems="Center">
              {options}
              <TipIconButton
                label={
                  details
                    ? tr('tips.hide_details', 'Hide details')
                    : tr('tips.details', 'Show details')
                }
                size="300"
                radii="300"
                variant="Surface"
                aria-expanded={details}
                onClick={() => setDetails(!details)}
              >
                {details ? (
                  <ChevronUp size={16} aria-hidden />
                ) : (
                  <ChevronDown size={16} aria-hidden />
                )}
              </TipIconButton>
            </Box>
          )
        }
      />
      {details && (
        <div className={css.Details}>
          <DeviceDetails device={device} />
          {children}
          {!deleted && !edit && (
            <Button
              className={css.Rename}
              size="300"
              variant="Secondary"
              fill="Soft"
              outlined
              radii="300"
              onClick={() => setEdit(true)}
              disabled={disabled}
              before={<Pencil size={14} aria-hidden />}
            >
              <Text size="B300">{tr('settings.rename_device', 'Rename')}</Text>
            </Button>
          )}
        </div>
      )}
      {edit && (
        <DeviceRename
          device={device}
          onCancel={() => setEdit(false)}
          onRename={handleRename}
          refreshDeviceList={refreshDeviceList}
        />
      )}
    </>
  );
}
