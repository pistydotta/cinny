import { useCallback, useState } from 'react';

// How the board looks and sounds, per device.
export type BoardTheme = 'green' | 'wood' | 'blue' | 'ember';
export type ChessPrefs = { theme: BoardTheme; sound: boolean; coordinates: boolean };

const KEY = 'blazeroom.chess.prefs';
const DEFAULTS: ChessPrefs = { theme: 'green', sound: true, coordinates: true };
export const BOARD_THEMES: BoardTheme[] = ['green', 'wood', 'blue', 'ember'];

export function parsePrefs(raw: string | null): ChessPrefs {
  try {
    const value = JSON.parse(raw ?? '{}');
    return {
      theme: BOARD_THEMES.includes(value.theme) ? value.theme : DEFAULTS.theme,
      sound: typeof value.sound === 'boolean' ? value.sound : DEFAULTS.sound,
      coordinates:
        typeof value.coordinates === 'boolean' ? value.coordinates : DEFAULTS.coordinates,
    };
  } catch {
    return DEFAULTS;
  }
}

const read = () => {
  try {
    return parsePrefs(localStorage.getItem(KEY));
  } catch {
    return DEFAULTS;
  }
};

export function useChessPrefs() {
  const [prefs, setPrefs] = useState(read);
  const update = useCallback((change: Partial<ChessPrefs>) => {
    setPrefs((prev) => {
      const next = { ...prev, ...change };
      try {
        localStorage.setItem(KEY, JSON.stringify(next));
      } catch {
        // Private mode: the choice lasts until the page closes.
      }
      return next;
    });
  }, []);
  return [prefs, update] as const;
}
