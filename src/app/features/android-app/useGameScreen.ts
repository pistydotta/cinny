import { useEffect, useRef } from 'react';
import { androidBridge } from './androidBridge';
import { GameNeed, createGameScreen } from './gameScreen';

const gameScreen = createGameScreen(androidBridge);

// Asks the Android app for these while mounted. In a browser or an older app nothing happens.
export const useGameScreen = (needs: GameNeed[]): void => {
  const key = needs.join();
  useEffect(() => {
    if (!key) return undefined;
    return gameScreen.hold(key.split(',') as GameNeed[]);
  }, [key]);
};

// While `active`, the Android app's back gesture calls this instead of leaving the page.
export const useGameBack = (active: boolean, onBack: () => void): void => {
  const latest = useRef(onBack);
  latest.current = onBack;
  useEffect(() => {
    if (!active) return undefined;
    return gameScreen.onBack(() => latest.current());
  }, [active]);
};
