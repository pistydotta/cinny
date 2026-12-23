import { useCallback, useRef, useSyncExternalStore } from 'react';
import { useLocation } from 'react-router-dom';
import { useShortScreen } from '../games/ui/shortScreen';
import { STILL_SIDEWAYS, keepsImmersive, pageNeeds } from './gameScreen';
import { useGameScreen } from './useGameScreen';

const useStillSideways = (): boolean =>
  useSyncExternalStore(
    useCallback((onChange) => {
      const query = window.matchMedia(STILL_SIDEWAYS);
      query.addEventListener('change', onChange);
      return () => query.removeEventListener('change', onChange);
    }, []),
    () => window.matchMedia(STILL_SIDEWAYS).matches
  );

// Mounted once beside the routes, for what every game page needs.
export function AndroidGameScreen() {
  const { pathname } = useLocation();
  const short = useShortScreen();
  const sideways = useStillSideways();
  const immersive = useRef(false);
  immersive.current = keepsImmersive(immersive.current, short, sideways);
  useGameScreen(pageNeeds(pathname, immersive.current));
  return null;
}
