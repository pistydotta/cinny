import React, { useEffect, useState } from 'react';
import { useAtomValue } from 'jotai';
import { Button, Text } from 'folds';
import { callEmbedAtom } from '../../state/callEmbed';
import { tr } from '../translation/tr';
import { publishedEntry, runningEntry } from './appVersion';
import { InstalledAppStrip } from './InstalledAppStrip';
import { installedApp, isNewerVersion, publishedAppVersion } from './installedApp';
import { UpdateStrip } from './UpdateStrip';
import * as css from './appUpdate.css';

const CHECK_EVERY_MS = 5 * 60 * 1000;

// Asks the server, now and then and whenever the tab comes back, whether something newer is out.
function useNewVersion(isOut: (() => Promise<boolean>) | undefined): boolean {
  const [available, setAvailable] = useState(false);

  useEffect(() => {
    if (!isOut) return undefined;

    let stopped = false;
    const check = () => {
      if (document.visibilityState !== 'visible') return;
      isOut()
        .then((out) => {
          if (!stopped && out) setAvailable(true);
        })
        .catch(() => undefined);
    };

    check();
    const timer = window.setInterval(check, CHECK_EVERY_MS);
    document.addEventListener('visibilitychange', check);
    window.addEventListener('online', check);
    return () => {
      stopped = true;
      window.clearInterval(timer);
      document.removeEventListener('visibilitychange', check);
      window.removeEventListener('online', check);
    };
  }, [isOut]);

  return available;
}

const running = runningEntry();
// The dev server has no built entry to compare.
const newSite =
  import.meta.env.DEV || !running
    ? undefined
    : async () => {
        const published = await publishedEntry();
        return !!published && published !== running;
      };

const app = installedApp(navigator.userAgent);
const newApp =
  app &&
  (async () => {
    const published = await publishedAppVersion(app.platform);
    return !!published && isNewerVersion(published, app.version);
  });

/**
 * A strip across the top of the app when blazeroom was updated since this tab loaded, or when the
 * Windows or Android app it's open in has a newer version. Updating would drop a call (and any
 * screen share), so during one it only says so; the button comes back once the call is over.
 * Closing it hides it until the tab is loaded again.
 */
export function AppUpdateBanner() {
  const siteAvailable = useNewVersion(newSite);
  const appAvailable = useNewVersion(newApp);
  const inCall = !!useAtomValue(callEmbedAtom);
  const [siteClosed, setSiteClosed] = useState(false);
  const [appClosed, setAppClosed] = useState(false);

  // One at a time. The site goes first: it's a reload, and may bring a better app strip.
  if (siteAvailable && !siteClosed)
    return (
      <UpdateStrip
        text={tr('app_update.available', 'A new version of blazeroom is out.')}
        inCall={inCall}
        onClose={() => setSiteClosed(true)}
        action={
          !inCall && (
            <Button
              className={css.Update}
              onClick={() => window.location.reload()}
              size="300"
              radii="300"
              variant="Primary"
              fill="Solid"
            >
              <Text size="B300">{tr('app_update.reload', 'Update')}</Text>
            </Button>
          )
        }
      />
    );
  if (app && appAvailable && !appClosed)
    return <InstalledAppStrip app={app} inCall={inCall} onClose={() => setAppClosed(true)} />;
  return null;
}
