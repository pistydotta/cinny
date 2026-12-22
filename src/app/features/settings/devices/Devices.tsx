import React from 'react';
import { Box } from 'folds';
import { SettingTile } from '../../../components/setting-tile';
import { useDeviceIds, useDeviceList, useSplitCurrentDevice } from '../../../hooks/useDeviceList';
import { useMatrixClient } from '../../../hooks/useMatrixClient';
import { DeviceKeyDetails, DeviceTile, DeviceTilePlaceholder, SignOutButton } from './DeviceTile';
import { OtherDevices } from './OtherDevices';
import { LocalBackup } from './LocalBackup';
import {
  DeviceVerificationOptions,
  EnableVerification,
  VerificationStatusBadge,
  VerifyCurrentDeviceTile,
} from './Verification';
import {
  useDeviceVerificationStatus,
  useUnverifiedDeviceCount,
  VerificationStatus,
} from '../../../hooks/useDeviceVerificationStatus';
import {
  useSecretStorageDefaultKeyId,
  useSecretStorageKeyContent,
} from '../../../hooks/useSecretStorage';
import { useCrossSigningActive } from '../../../hooks/useCrossSigning';
import { BackupRestoreTile } from '../../../components/BackupRestore';
import { tr } from '../../translation/tr';
import { SettingsRow, SettingsSection } from '../SettingsSection';

// Verification, where the account is signed in and the message keys.
export function Devices({ onLogout }: { onLogout: () => void }) {
  const mx = useMatrixClient();
  const crypto = mx.getCrypto();
  const crossSigningActive = useCrossSigningActive();
  const [devices, refreshDeviceList] = useDeviceList();

  const [currentDevice, otherDevices] = useSplitCurrentDevice(devices);
  const verificationStatus = useDeviceVerificationStatus(
    crypto,
    mx.getSafeUserId(),
    currentDevice?.device_id
  );

  const otherDevicesId = useDeviceIds(otherDevices);
  const unverifiedDeviceCount = useUnverifiedDeviceCount(
    crypto,
    mx.getSafeUserId(),
    otherDevicesId
  );

  const defaultSecretStorageKeyId = useSecretStorageDefaultKeyId();
  const defaultSecretStorageKeyContent = useSecretStorageKeyContent(
    defaultSecretStorageKeyId ?? ''
  );

  return (
    <>
      <SettingsSection>
        <SettingsRow>
          <SettingTile
            title={tr('settings.verify', 'Device verification')}
            description={tr(
              'settings.verify_hint',
              'Proves this device is yours, so it can read encrypted messages.'
            )}
            after={
              <>
                <EnableVerification visible={!crossSigningActive} />
                {crossSigningActive && (
                  <Box gap="200" alignItems="Center">
                    <VerificationStatusBadge
                      verificationStatus={verificationStatus}
                      otherUnverifiedCount={unverifiedDeviceCount}
                    />
                    <DeviceVerificationOptions />
                  </Box>
                )}
              </>
            }
          />
          {crossSigningActive &&
            verificationStatus === VerificationStatus.Unverified &&
            defaultSecretStorageKeyId &&
            defaultSecretStorageKeyContent && (
              <VerifyCurrentDeviceTile
                secretStorageKeyId={defaultSecretStorageKeyId}
                secretStorageKeyContent={defaultSecretStorageKeyContent}
              />
            )}
        </SettingsRow>
      </SettingsSection>
      <SettingsSection
        title={tr('settings.section.signed_in', 'Where you are signed in')}
        description={tr('settings.signed_in_hint', 'Sign out anything you do not recognize.')}
      >
        {currentDevice ? (
          <SettingsRow keywords={tr('settings.this_device', 'This device')}>
            <DeviceTile
              device={currentDevice}
              current
              refreshDeviceList={refreshDeviceList}
              options={<SignOutButton onClick={onLogout} />}
            >
              {crypto && <DeviceKeyDetails crypto={crypto} />}
            </DeviceTile>
          </SettingsRow>
        ) : (
          <DeviceTilePlaceholder />
        )}
        {devices === undefined && (
          <>
            <DeviceTilePlaceholder />
            <DeviceTilePlaceholder />
          </>
        )}
        {otherDevices && (
          <OtherDevices
            devices={otherDevices}
            refreshDeviceList={refreshDeviceList}
            showVerification={
              crossSigningActive && verificationStatus === VerificationStatus.Verified
            }
          />
        )}
      </SettingsSection>
      <SettingsSection title={tr('settings.section.message_keys', 'Message keys')}>
        {crypto && crossSigningActive && verificationStatus === VerificationStatus.Verified && (
          <SettingsRow>
            <BackupRestoreTile crypto={crypto} />
          </SettingsRow>
        )}
        <LocalBackup />
      </SettingsSection>
    </>
  );
}
