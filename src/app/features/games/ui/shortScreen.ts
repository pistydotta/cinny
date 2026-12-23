import { useCallback, useSyncExternalStore } from 'react';

// A phone held sideways: wide enough for the computer's layout, but under 500px tall. Every
// other breakpoint reads the width, so a game's layout for this shape hangs on this one query.
// The minimum width keeps an upright phone with its keyboard open out of it.
export const SHORT_SCREEN = 'screen and (max-height: 500px) and (min-width: 560px)';

export const useShortScreen = (): boolean =>
  useSyncExternalStore(
    useCallback((onChange) => {
      const query = window.matchMedia(SHORT_SCREEN);
      query.addEventListener('change', onChange);
      return () => query.removeEventListener('change', onChange);
    }, []),
    () => window.matchMedia(SHORT_SCREEN).matches
  );
