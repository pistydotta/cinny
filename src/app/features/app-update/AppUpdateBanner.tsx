import React, { useEffect, useState } from 'react';
import { useAtomValue } from 'jotai';
import { Box, Button, Icon, IconButton, Icons, Text } from 'folds';
import { callEmbedAtom } from '../../state/callEmbed';
import { tr } from '../translation/tr';
import { publishedEntry, runningEntry } from './appVersion';
import * as css from './appUpdate.css';

const CHECK_EVERY_MS = 5 * 60 * 1000;

// Asks the server, now and then and whenever the tab comes back, whether a newer build is out.
function useNewVersion(): boolean {
  const [available, setAvailable] = useState(false);

  useEffect(() => {
    // The dev server has no built entry to compare.
    if (import.meta.env.DEV) return undefined;
    const running = runningEntry();
    if (!running) return undefined;

    let stopped = false;
    const check = () => {
      if (document.visibilityState !== 'visible') return;
      publishedEntry()
        .then((published) => {
          if (!stopped && published && published !== running) setAvailable(true);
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
  }, []);

  return available;
}

/**
 * A strip across the top of the app when blazeroom was updated since this tab loaded. Reloading
 * would drop a call (and any screen share), so during one it only says so; the Update button
 * comes back once the call is over. Closing it hides it until the tab is loaded again.
 */
export function AppUpdateBanner() {
  const available = useNewVersion();
  const inCall = !!useAtomValue(callEmbedAtom);
  const [closed, setClosed] = useState(false);
  if (!available || closed) return null;

  return (
    <Box className={css.Strip} shrink="No" alignItems="Center" role="status">
      <Icon className={css.Icon} size="100" src={Icons.Reload} />
      <Text className={css.Text} size="T300">
        {tr('app_update.available', 'A new version of blazeroom is out.')}
        {inCall && (
          <span className={css.Hint}> {tr('app_update.after_call', 'Update after the call.')}</span>
        )}
      </Text>
      {!inCall && (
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
      )}
      <IconButton
        className={css.Close}
        onClick={() => setClosed(true)}
        size="300"
        radii="300"
        variant="Surface"
        fill="None"
        aria-label={tr('common.close', 'Close')}
      >
        <Icon size="100" src={Icons.Cross} />
      </IconButton>
    </Box>
  );
}
