import React, { useEffect, useRef, useState } from 'react';
import { Icon, Icons } from 'folds';
import { Chessground } from 'chessground';
import type { Api } from 'chessground/api';
import type { Config } from 'chessground/config';
import type { DrawShape } from 'chessground/draw';
import type { Key } from 'chessground/types';
import 'chessground/assets/chessground.base.css';
import 'chessground/assets/chessground.cburnett.css';
import { tr } from '../../translation/tr';
import { Color } from './chessLogic';
import { BoardTheme } from './prefs';
import { PieceIcon } from './PieceIcon';
import * as css from './chess.css';

export type BoardArrow = { from: string; to: string; brush?: 'green' | 'blue' | 'red' | 'yellow' };

type Props = {
  fen: string;
  orientation: Color;
  // The side whose pieces I may move now (undefined: none), and where they may go.
  myColor?: Color;
  dests?: Map<string, string[]>;
  lastMove?: { from: string; to: string } | null;
  check?: boolean;
  // Moves may be queued on the opponent's turn and are played as soon as it ends.
  premove?: boolean;
  isPromotion?: (from: string, to: string) => boolean;
  onMove?: (from: string, to: string, promotion?: string) => void;
  arrows?: BoardArrow[];
  theme: BoardTheme;
  coordinates: boolean;
};

const PROMOTIONS = ['q', 'n', 'r', 'b'];
const ROLE: Record<string, string> = { q: 'queen', n: 'knight', r: 'rook', b: 'bishop' };

// chessground (Lichess's board, GPL-3.0): drag or click to move, animations, premoves, arrows
// with the right mouse button. Positions come from props; the board never decides legality.
export function ChessBoardView({
  fen,
  orientation,
  myColor,
  dests,
  lastMove,
  check,
  premove,
  isPromotion,
  onMove,
  arrows,
  theme,
  coordinates,
}: Props) {
  const element = useRef<HTMLDivElement>(null);
  const api = useRef<Api>();
  const [promotion, setPromotion] = useState<{ from: string; to: string }>();
  // Callbacks change every render; the board keeps the ones it was made with.
  const latest = useRef({ onMove, isPromotion, fen });
  latest.current = { onMove, isPromotion, fen };

  const turnColor: Color = fen.split(' ')[1] === 'b' ? 'black' : 'white';

  useEffect(() => {
    if (!element.current) return undefined;
    const board = Chessground(element.current, {
      fen,
      orientation,
      coordinates,
      animation: { enabled: true, duration: 180 },
      highlight: { lastMove: true, check: true },
      draggable: { enabled: true, showGhost: true },
      drawable: { enabled: true, eraseOnClick: true },
      movable: {
        free: false,
        showDests: true,
        events: {
          // A queued promotion lands here too once it's played: the player always picks the piece.
          after: (from, to) => {
            const { onMove: move, isPromotion: promotes } = latest.current;
            if (promotes?.(from, to)) setPromotion({ from, to });
            else move?.(from, to);
          },
        },
      },
    });
    api.current = board;
    return () => {
      board.destroy();
      api.current = undefined;
    };
    // The board is made once; every later change goes through `set` below.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // The position changed under an open picker (a takeback, the other player's flag). This runs
  // before the effect below, so a queued promotion played there still opens its picker.
  useEffect(() => setPromotion(undefined), [fen]);

  useEffect(() => {
    const board = api.current;
    if (!board) return;
    const config: Config = {
      fen,
      orientation,
      turnColor,
      coordinates,
      check: check ? turnColor : false,
      lastMove: lastMove ? ([lastMove.from, lastMove.to] as Key[]) : undefined,
      movable: {
        color: myColor,
        dests: (myColor === turnColor ? dests : new Map()) as Map<Key, Key[]>,
      },
      premovable: { enabled: Boolean(premove && myColor) },
    };
    board.set(config);
    if (!premove || !myColor) board.cancelPremove();
    // It's my turn again: play what I queued, if it's still legal.
    if (myColor && myColor === turnColor) board.playPremove();
  }, [fen, orientation, turnColor, myColor, dests, lastMove, check, premove, coordinates]);

  useEffect(() => {
    api.current?.setAutoShapes(
      (arrows ?? []).map(
        (a): DrawShape => ({ orig: a.from as Key, dest: a.to as Key, brush: a.brush ?? 'green' })
      )
    );
  }, [arrows]);

  useEffect(() => {
    if (!promotion) return undefined;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      setPromotion(undefined);
      api.current?.set({ fen: latest.current.fen });
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [promotion]);

  const cancelPromotion = () => {
    setPromotion(undefined);
    api.current?.set({ fen: latest.current.fen });
  };

  const promotionColumn = () => {
    if (!promotion) return null;
    const file = promotion.to.charCodeAt(0) - 97;
    const x = orientation === 'white' ? file : 7 - file;
    // The picker opens from the promotion square towards the middle of the board.
    const top = (orientation === 'white') === (promotion.to[1] === '8');
    return (
      <div
        className={css.PromotionScrim}
        role="dialog"
        aria-label={tr('chess.promote', 'Promote to')}
      >
        <button
          type="button"
          className={css.PromotionCancel}
          aria-label={tr('chess.promote_cancel', 'Cancel the promotion')}
          onClick={cancelPromotion}
        />
        <div
          className={css.PromotionColumn}
          data-from={top ? 'top' : 'bottom'}
          style={{
            // On a short screen the picker is wider than one square. Anchor to the nearer edge.
            ...(x < 4 ? { left: `${x * 12.5}%` } : { right: `${(7 - x) * 12.5}%` }),
            ...(top ? { top: 0 } : { bottom: 0, flexDirection: 'column-reverse' }),
          }}
        >
          {PROMOTIONS.map((p) => {
            const name = tr(`chess.piece.${ROLE[p]}`, ROLE[p]);
            return (
              <button
                key={p}
                type="button"
                className={css.PromotionChoice}
                aria-label={name}
                title={name}
                onClick={() => {
                  const choice = promotion;
                  setPromotion(undefined);
                  latest.current.onMove?.(choice.from, choice.to, p);
                }}
              >
                <PieceIcon piece={ROLE[p]} color={turnColor} />
                <span className={css.PromotionName}>{name}</span>
              </button>
            );
          })}
          <button
            type="button"
            className={css.PromotionClose}
            aria-label={tr('chess.promote_cancel', 'Cancel the promotion')}
            title={tr('chess.promote_cancel', 'Cancel the promotion')}
            onClick={cancelPromotion}
          >
            <Icon src={Icons.Cross} size="200" />
          </button>
        </div>
      </div>
    );
  };

  return (
    <div className={css.BoardFrame} data-theme={theme}>
      <div ref={element} className={css.Board} />
      {promotionColumn()}
    </div>
  );
}
