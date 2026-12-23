import React, { ReactNode } from 'react';
import { Icon, Icons } from 'folds';
import { tr } from '../../translation/tr';
import { GameDialog } from '../ui/GameDialog';
import { gameIconButton } from '../ui/gameUi.css';
import { BOARD_THEMES, BoardTheme, ChessPrefs } from './prefs';
import * as css from './chess.css';

// The game screen: the board between the two players on the left, everything else on the right.
// Upright, the side panel goes below. Sideways, the player bars flank the panel instead.
export function GameLayout({
  top,
  board,
  bottom,
  evalBar,
  side,
}: {
  top: ReactNode;
  board: ReactNode;
  bottom: ReactNode;
  evalBar?: ReactNode;
  side: ReactNode;
}) {
  return (
    <div className={css.GameLayout}>
      <div className={css.BoardColumn}>
        {top}
        <div className={css.BoardRow}>
          {evalBar}
          <div className={css.BoardSlot}>{board}</div>
        </div>
        {bottom}
      </div>
      <aside className={css.SidePanel}>{side}</aside>
    </div>
  );
}

const themeName = (theme: BoardTheme) =>
  ({
    green: tr('chess.theme_name.green', 'Green'),
    wood: tr('chess.theme_name.wood', 'Wood'),
    blue: tr('chess.theme_name.blue', 'Blue'),
    ember: tr('chess.theme_name.ember', 'Ember'),
  }[theme]);

export function BoardButtons({
  onFlip,
  onSettings,
}: {
  onFlip: () => void;
  onSettings: () => void;
}) {
  return (
    <>
      <button
        type="button"
        className={gameIconButton({ variant: 'ghost', size: 'md' })}
        onClick={onFlip}
        aria-label={tr('chess.flip', 'Flip board')}
        title={tr('chess.flip', 'Flip board')}
      >
        <Icon size="200" src={Icons.ArrowUpDown} />
      </button>
      <button
        type="button"
        className={gameIconButton({ variant: 'ghost', size: 'md' })}
        onClick={onSettings}
        aria-label={tr('chess.settings', 'Board settings')}
        title={tr('chess.settings', 'Board settings')}
      >
        <Icon size="200" src={Icons.Setting} />
      </button>
    </>
  );
}

export function BoardSettings({
  prefs,
  onChange,
  onClose,
}: {
  prefs: ChessPrefs;
  onChange: (change: Partial<ChessPrefs>) => void;
  onClose: () => void;
}) {
  return (
    <GameDialog title={tr('chess.settings', 'Board settings')} onClose={onClose} size="sm">
      <div className={css.Settings}>
        <span className={css.FieldLabel}>{tr('chess.theme', 'Board')}</span>
        <div className={css.ThemeRow} role="radiogroup" aria-label={tr('chess.theme', 'Board')}>
          {BOARD_THEMES.map((theme) => (
            <button
              key={theme}
              type="button"
              role="radio"
              aria-checked={prefs.theme === theme}
              className={css.ThemeChoice}
              onClick={() => onChange({ theme })}
            >
              <span className={css.ThemeSwatch} data-theme={theme} />
              {themeName(theme)}
            </button>
          ))}
        </div>
        <label className={css.Check} htmlFor="chess-sound">
          <input
            id="chess-sound"
            type="checkbox"
            checked={prefs.sound}
            onChange={(e) => onChange({ sound: e.target.checked })}
          />
          {tr('chess.sound', 'Move sounds')}
        </label>
        <label className={css.Check} htmlFor="chess-coordinates">
          <input
            id="chess-coordinates"
            type="checkbox"
            checked={prefs.coordinates}
            onChange={(e) => onChange({ coordinates: e.target.checked })}
          />
          {tr('chess.coordinates', 'Show coordinates')}
        </label>
      </div>
    </GameDialog>
  );
}
