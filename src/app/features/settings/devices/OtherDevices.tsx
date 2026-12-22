import React, { useCallback, useState } from 'react';
import { Box, Button, Spinner, Text } from 'folds';
import { AuthDict, IMyDevice, MatrixError } from 'matrix-js-sdk';
import { ActionUIA, ActionUIAFlowsLoader } from '../../../components/ActionUIA';
import { DeviceDeleteBtn, DeviceTile } from './DeviceTile';
import { AsyncState, AsyncStatus, useAsync } from '../../../hooks/useAsyncCallback';
import { useMatrixClient } from '../../../hooks/useMatrixClient';
import { useUIAMatrixError } from '../../../hooks/useUIAFlows';
import { DeviceVerificationStatus } from '../../../components/DeviceVerificationStatus';
import { VerifyOtherDeviceTile } from './Verification';
import { VerificationStatus } from '../../../hooks/useDeviceVerificationStatus';
import { useAuthMetadata } from '../../../hooks/useAuthMetadata';
import { withSearchParam } from '../../../pages/pathUtils';
import { useAccountManagementActions } from '../../../hooks/useAccountManagement';
import { SettingTile } from '../../../components/setting-tile';
import { SettingsRow } from '../SettingsSection';
import { splitDevices } from './recentDevices';
import * as shell from '../../settings-shell/settingsShell.css';
import { tr } from '../../translation/tr';

type OtherDevicesProps = {
  devices: IMyDevice[];
  refreshDeviceList: () => Promise<void>;
  showVerification?: boolean;
};
export function OtherDevices({ devices, refreshDeviceList, showVerification }: OtherDevicesProps) {
  const mx = useMatrixClient();
  const crypto = mx.getCrypto();
  const authMetadata = useAuthMetadata();
  const accountManagementActions = useAccountManagementActions();

  const [deleted, setDeleted] = useState<Set<string>>(new Set());

  const handleDashboardOIDC = useCallback(() => {
    const authUrl = authMetadata?.account_management_uri ?? authMetadata?.issuer;
    if (!authUrl) return;

    window.open(
      withSearchParam(authUrl, {
        action: accountManagementActions.sessionsList,
      }),
      '_blank'
    );
  }, [authMetadata, accountManagementActions]);

  const handleDeleteOIDC = useCallback(
    (deviceId: string) => {
      const authUrl = authMetadata?.account_management_uri ?? authMetadata?.issuer;
      if (!authUrl) return;

      window.open(
        withSearchParam(authUrl, {
          action: accountManagementActions.sessionEnd,
          device_id: deviceId,
        }),
        '_blank'
      );
    },
    [authMetadata, accountManagementActions]
  );

  const handleToggleDelete = useCallback((deviceId: string) => {
    setDeleted((deviceIds) => {
      const newIds = new Set(deviceIds);
      if (newIds.has(deviceId)) {
        newIds.delete(deviceId);
      } else {
        newIds.add(deviceId);
      }
      return newIds;
    });
  }, []);

  const [deleteState, setDeleteState] = useState<AsyncState<void, MatrixError>>({
    status: AsyncStatus.Idle,
  });

  const deleteDevices = useAsync(
    useCallback(
      async (authDict?: AuthDict) => {
        await mx.deleteMultipleDevices(Array.from(deleted), authDict);
      },
      [mx, deleted]
    ),
    useCallback(
      (state: typeof deleteState) => {
        if (state.status === AsyncStatus.Success) {
          setDeleted(new Set());
          refreshDeviceList();
        }
        setDeleteState(state);
      },
      [refreshDeviceList]
    )
  );
  const [authData, deleteError] = useUIAMatrixError(
    deleteState.status === AsyncStatus.Error ? deleteState.error : undefined
  );
  const deleting = deleteState.status === AsyncStatus.Loading || authData !== undefined;

  const handleCancelDelete = () => setDeleted(new Set());
  const handleCancelAuth = useCallback(() => {
    setDeleteState({ status: AsyncStatus.Idle });
  }, []);

  const [showOlder, setShowOlder] = useState(false);
  const { recent, older } = splitDevices(devices, Date.now());
  const shown = showOlder ? [...recent, ...older] : recent;

  return devices.length > 0 ? (
    <>
      {authMetadata && (
        <SettingsRow>
          <SettingTile
            title={tr('settings.device_dashboard', 'Device dashboard')}
            description={tr('settings.device_dashboard_hint', 'Manage your devices on its site.')}
            after={
              <Button
                size="300"
                variant="Secondary"
                fill="Soft"
                radii="300"
                outlined
                onClick={handleDashboardOIDC}
              >
                <Text size="B300">{tr('settings.open', 'Open')}</Text>
              </Button>
            }
          />
        </SettingsRow>
      )}
      {shown.map((device) => (
        <SettingsRow key={device.device_id} danger={deleted.has(device.device_id)}>
          <DeviceTile
            device={device}
            deleted={deleted.has(device.device_id)}
            refreshDeviceList={refreshDeviceList}
            disabled={deleting}
            options={
              <DeviceDeleteBtn
                deviceId={device.device_id}
                deleted={!authMetadata && deleted.has(device.device_id)}
                onDeleteToggle={authMetadata ? handleDeleteOIDC : handleToggleDelete}
                disabled={!authMetadata && deleting}
              />
            }
          />
          {showVerification && crypto && (
            <DeviceVerificationStatus
              crypto={crypto}
              userId={mx.getSafeUserId()}
              deviceId={device.device_id}
            >
              {(status) =>
                status === VerificationStatus.Unverified && (
                  <VerifyOtherDeviceTile crypto={crypto} deviceId={device.device_id} />
                )
              }
            </DeviceVerificationStatus>
          )}
        </SettingsRow>
      ))}
      {older.length > 0 && (
        <SettingsRow>
          <SettingTile
            title={tr('settings.older_devices', 'Older devices: {{count}}', {
              count: older.length,
            })}
            description={tr('settings.older_devices_hint', 'The ones you used least recently.')}
            after={
              <Button
                size="300"
                variant="Secondary"
                fill="Soft"
                radii="300"
                outlined
                aria-expanded={showOlder}
                onClick={() => setShowOlder(!showOlder)}
              >
                <Text size="B300">
                  {showOlder
                    ? tr('settings.collapse', 'Hide')
                    : tr('settings.show_all', 'Show all')}
                </Text>
              </Button>
            }
          />
        </SettingsRow>
      )}
      {deleted.size > 0 && (
        <div className={shell.SaveBar}>
          <Box grow="Yes" direction="Column">
            {deleteError ? (
              <Text size="T200">
                <b>
                  {tr('settings.sign_out_failed', "Couldn't sign them out. Try again.")}{' '}
                  {deleteError.message}
                </b>
              </Text>
            ) : (
              <Text size="T200">
                <b>
                  {tr('settings.sign_out_selected', 'Devices to sign out: {{count}}', {
                    count: deleted.size,
                  })}
                </b>
              </Text>
            )}
            {authData && (
              <ActionUIAFlowsLoader
                authData={authData}
                unsupported={() => (
                  <Text size="T200">
                    {tr(
                      'settings.sign_out_unsupported',
                      'This app cannot confirm it is you the way the server asks.'
                    )}
                  </Text>
                )}
              >
                {(ongoingFlow) => (
                  <ActionUIA
                    authData={authData}
                    ongoingFlow={ongoingFlow}
                    action={deleteDevices}
                    onCancel={handleCancelAuth}
                  />
                )}
              </ActionUIAFlowsLoader>
            )}
          </Box>
          <div className={shell.SaveBarActions}>
            <Button
              size="300"
              variant="Secondary"
              fill="Soft"
              radii="300"
              disabled={deleting}
              onClick={handleCancelDelete}
            >
              <Text size="B300">{tr('common.cancel', 'Cancel')}</Text>
            </Button>
            <Button
              size="300"
              variant="Critical"
              radii="300"
              disabled={deleting}
              before={deleting && <Spinner variant="Critical" fill="Solid" size="100" />}
              onClick={() => deleteDevices()}
            >
              <Text size="B300">{tr('settings.sign_out', 'Sign out')}</Text>
            </Button>
          </div>
        </div>
      )}
    </>
  ) : null;
}
