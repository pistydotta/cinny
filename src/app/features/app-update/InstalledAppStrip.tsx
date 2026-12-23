import React, { useEffect, useState } from 'react';
import { Button, Text } from 'folds';
import { androidBridge } from '../android-app/androidBridge';
import { tr } from '../translation/tr';
import {
  APP_DOWNLOAD_URL,
  APP_NAME,
  AppUpdateProgress,
  InstalledApp,
  parseProgress,
  updatesItself,
} from './installedApp';
import { UpdateStrip } from './UpdateStrip';
import * as css from './appUpdate.css';

const WINDOWS_EVENT = 'blazeroom-app-update';

// What the app says after Update. It stays undefined in one too old to update itself.
function useProgress({ platform }: InstalledApp) {
  const [progress, setProgress] = useState<AppUpdateProgress>();

  useEffect(() => {
    if (platform === 'android')
      return androidBridge.on('appUpdate', (message) => setProgress(parseProgress(message)));
    const onEvent = (evt: Event) => setProgress(parseProgress((evt as CustomEvent).detail));
    window.addEventListener(WINDOWS_EVENT, onEvent);
    return () => window.removeEventListener(WINDOWS_EVENT, onEvent);
  }, [platform]);

  return progress;
}

type InstalledAppStripProps = { app: InstalledApp; inCall: boolean; onClose: () => void };

/** The strip for a new version of the Windows or Android app itself, which a reload can't bring. */
export function InstalledAppStrip({ app, inCall, onClose }: InstalledAppStripProps) {
  const { platform } = app;
  const progress = useProgress(app);
  const [downloaded, setDownloaded] = useState(false);
  const selfUpdating = updatesItself(app);
  const failed = progress?.state === 'failed';

  const text = () => {
    if (progress?.state === 'downloading')
      return tr('app_update.app_downloading', 'Downloading the update… {{percent}}%', {
        percent: progress.percent,
      });
    if (progress?.state === 'installing')
      return platform === 'windows'
        ? tr('app_update.app_installing_windows', 'Updating. The app will open again.')
        : tr('app_update.app_installing_android', 'Confirm the installation on Android.');
    if (downloaded) return tr('app_update.app_downloaded', 'Open the downloaded file to update.');
    if (failed) return tr('app_update.app_failed', 'The app couldn’t be updated.');
    return tr('app_update.app_available', 'A new version of the {{platform}} app is out.', {
      platform: APP_NAME[platform],
    });
  };

  // Android's installer can be dismissed, so there Update stays for another try.
  const busy =
    progress?.state === 'downloading' ||
    (progress?.state === 'installing' && platform === 'windows');

  const action = () => {
    if (inCall || busy) return undefined;
    if (selfUpdating && !failed && platform === 'android')
      return (
        <Button
          className={css.Update}
          onClick={() => androidBridge.send({ type: 'updateApp' })}
          size="300"
          radii="300"
          variant="Primary"
          fill="Solid"
        >
          <Text size="B300">{tr('app_update.reload', 'Update')}</Text>
        </Button>
      );
    // The Windows app catches this link and updates itself. After a failure it's opened outside
    // instead, where the browser downloads the installer.
    const outside = failed && platform === 'windows';
    return (
      <Button
        as="a"
        className={css.Update}
        href={APP_DOWNLOAD_URL[platform]}
        {...(outside ? { target: '_blank', rel: 'noreferrer' } : { download: true })}
        onClick={() => setDownloaded(!selfUpdating || failed)}
        size="300"
        radii="300"
        variant="Primary"
        fill="Solid"
      >
        <Text size="B300">
          {selfUpdating && !failed
            ? tr('app_update.reload', 'Update')
            : tr('apps.download', 'Download')}
        </Text>
      </Button>
    );
  };

  return <UpdateStrip text={text()} inCall={inCall} action={action()} onClose={onClose} />;
}
