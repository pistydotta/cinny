import React, { useCallback } from 'react';
import { Text, Switch, Button, color, Spinner } from 'folds';
import { IPusherRequest } from 'matrix-js-sdk';
import { SettingTile } from '../../../components/setting-tile';
import { useSetting } from '../../../state/hooks/settings';
import { settingsAtom } from '../../../state/settings';
import { getNotificationState, usePermissionState } from '../../../hooks/usePermission';
import { useEmailNotifications } from '../../../hooks/useEmailNotifications';
import { AsyncStatus, useAsyncCallback } from '../../../hooks/useAsyncCallback';
import { useMatrixClient } from '../../../hooks/useMatrixClient';
import { PushNotificationsTile } from '../../push/PushNotifications';
import { AndroidPushTile } from '../../android-app/AndroidPush';
import { SettingsRow, SettingsSection } from '../SettingsSection';
import { tr } from '../../translation/tr';

function EmailNotification() {
  const mx = useMatrixClient();
  const [result, refreshResult] = useEmailNotifications();

  const [setState, setEnable] = useAsyncCallback(
    useCallback(
      async (email: string, enable: boolean) => {
        if (enable) {
          await mx.setPusher({
            kind: 'email',
            app_id: 'm.email',
            pushkey: email,
            app_display_name: 'Email Notifications',
            device_display_name: email,
            lang: 'en',
            data: {
              brand: 'blazeroom',
            },
            append: true,
          });
          return;
        }
        await mx.setPusher({
          pushkey: email,
          app_id: 'm.email',
          kind: null,
        } as unknown as IPusherRequest);
      },
      [mx]
    )
  );

  const handleChange = (value: boolean) => {
    if (result && result.email) {
      setEnable(result.email, value).then(() => {
        refreshResult();
      });
    }
  };

  // No email on the account, and this server can't add one: nothing to turn on.
  if (result && !result.email) return null;

  return (
    <SettingsRow>
      <SettingTile
        title={tr('notification_settings.email', 'Email')}
        description={
          <>
            {result &&
              result.email &&
              tr('notification_settings.email_desc_with', 'Send alerts to {{email}}.', {
                email: result.email,
              })}
            {result === null && (
              <Text as="span" style={{ color: color.Critical.Main }} size="T200">
                {tr('notification_settings.email_error', 'Something went wrong.')}
              </Text>
            )}
            {result === undefined &&
              tr('notification_settings.email_desc', 'Send alerts to your email.')}
          </>
        }
        after={
          <>
            {setState.status !== AsyncStatus.Loading &&
              typeof result === 'object' &&
              result?.email && (
                <Switch
                  aria-label={tr('notification_settings.email', 'Email')}
                  value={result.enabled}
                  onChange={handleChange}
                />
              )}
            {(setState.status === AsyncStatus.Loading || result === undefined) && (
              <Spinner variant="Secondary" />
            )}
          </>
        }
      />
    </SettingsRow>
  );
}

export function SystemNotification() {
  const notifPermission = usePermissionState('notifications', getNotificationState());
  const [showNotifications, setShowNotifications] = useSetting(settingsAtom, 'showNotifications');
  const [isNotificationSounds, setIsNotificationSounds] = useSetting(
    settingsAtom,
    'isNotificationSounds'
  );

  const requestNotificationPermission = () => {
    window.Notification.requestPermission();
  };

  return (
    <SettingsSection>
      <PushNotificationsTile />
      <AndroidPushTile />
      <SettingsRow>
        <SettingTile
          title={tr('notification_settings.desktop', 'Desktop notifications')}
          description={
            notifPermission === 'denied' ? (
              <Text as="span" style={{ color: color.Critical.Main }} size="T200">
                {'Notification' in window
                  ? tr(
                      'notification_settings.desktop_blocked',
                      'Notification permission is blocked. Please allow notification permission from browser address bar.'
                    )
                  : tr(
                      'notification_settings.desktop_unsupported',
                      'Notifications are not supported by the system.'
                    )}
              </Text>
            ) : (
              <span>
                {tr('notification_settings.desktop_desc', 'Show an alert when a message arrives.')}
              </span>
            )
          }
          after={
            notifPermission === 'prompt' ? (
              <Button size="300" radii="300" onClick={requestNotificationPermission}>
                <Text size="B300">{tr('notification_settings.enable', 'Enable')}</Text>
              </Button>
            ) : (
              <Switch
                aria-label={tr('notification_settings.desktop', 'Desktop notifications')}
                disabled={notifPermission !== 'granted'}
                value={showNotifications}
                onChange={setShowNotifications}
              />
            )
          }
        />
      </SettingsRow>
      <SettingsRow>
        <SettingTile
          title={tr('notification_settings.sound', 'Sound')}
          description={tr(
            'notification_settings.sound_desc',
            'Play a sound when a message arrives.'
          )}
          after={
            <Switch
              aria-label={tr('notification_settings.sound', 'Sound')}
              value={isNotificationSounds}
              onChange={setIsNotificationSounds}
            />
          }
        />
      </SettingsRow>
      <EmailNotification />
    </SettingsSection>
  );
}
