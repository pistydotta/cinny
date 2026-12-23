import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Icon, Icons } from 'folds';
import { tr } from '../../translation/tr';
import { gameIconButton } from '../ui/gameUi.css';
import { useShortScreen } from '../ui/shortScreen';
import { Judgement, Ply } from './chessLogic';
import * as css from './chess.css';

const MARK: Record<Judgement, string> = { inaccuracy: '?!', mistake: '?', blunder: '??' };

/**
 * Which position the board shows: a ply number (0 is the start) or null to follow the game.
 * The arrow keys step through it unless a text field has the focus.
 */
export function useHistoryNav(length: number) {
  const [viewed, setViewed] = useState<number | null>(null);
  const ply = viewed === null ? length : Math.min(viewed, length);
  const go = useCallback(
    (next: number) => setViewed(next >= length ? null : Math.max(0, next)),
    [length]
  );
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && /^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName)) return;
      if (target?.isContentEditable) return;
      const to = {
        ArrowLeft: ply - 1,
        ArrowRight: ply + 1,
        ArrowUp: 0,
        ArrowDown: length,
        Home: 0,
        End: length,
      }[e.key];
      if (to === undefined) return;
      e.preventDefault();
      go(to);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [ply, length, go]);
  return { ply, live: ply === length, go };
}

export function MoveList({
  plies,
  ply,
  onGo,
  judgements,
  result,
}: {
  plies: Ply[];
  ply: number;
  onGo: (ply: number) => void;
  // By ply number (1 is white's first move).
  judgements?: (Judgement | null)[];
  result?: string;
}) {
  const list = useRef<HTMLDivElement>(null);
  const short = useShortScreen();
  // Keeps the current move in view by scrolling the list only (scrollIntoView would move the
  // page too, which on a phone takes the board off screen).
  useEffect(() => {
    const box = list.current;
    if (!box) return undefined;
    const showMove = () => {
      const current = box.querySelector<HTMLElement>('[aria-current="true"]');
      if (!current || ply === plies.length) {
        box.scrollTop = box.scrollHeight;
        return;
      }
      const top = current.offsetTop;
      if (top < box.scrollTop) box.scrollTop = top;
      else if (top + current.offsetHeight > box.scrollTop + box.clientHeight)
        box.scrollTop = top + current.offsetHeight - box.clientHeight;
    };
    showMove();
    // Offers and the review can shorten the list without changing the current move.
    if (!short) return undefined;
    const observer = new ResizeObserver(showMove);
    observer.observe(box);
    return () => observer.disconnect();
  }, [ply, plies.length, short]);

  const rows: number[] = [];
  for (let i = 0; i < plies.length; i += 2) rows.push(i);
  const cell = (index: number) => {
    const p = plies[index];
    if (!p) return <span className={css.MoveCell} />;
    const n = index + 1;
    const judgement = judgements?.[n];
    return (
      <button
        type="button"
        className={css.MoveCell}
        aria-current={ply === n}
        data-judgement={judgement ?? undefined}
        onClick={() => onGo(n)}
      >
        {p.san}
        {judgement && <span className={css.MoveMark}>{MARK[judgement]}</span>}
      </button>
    );
  };

  return (
    <div className={css.MovesPanel}>
      <div className={css.MoveRows} ref={list} aria-label={tr('chess.moves', 'Moves')}>
        {!plies.length && <p className={css.MovesEmpty}>{tr('chess.no_moves', 'No moves yet.')}</p>}
        {rows.map((i) => (
          <div key={i} className={css.MoveRow}>
            <span className={css.MoveNumber}>{i / 2 + 1}.</span>
            {cell(i)}
            {cell(i + 1)}
          </div>
        ))}
        {!short && result && <p className={css.MovesResult}>{result}</p>}
      </div>
      {short && result && <p className={css.MovesResult}>{result}</p>}
      <div className={css.NavRow}>
        {(
          [
            [0, Icons.ChevronLeft, tr('chess.nav.first', 'First move'), true],
            [ply - 1, Icons.ChevronLeft, tr('chess.nav.prev', 'Previous move'), false],
            [ply + 1, Icons.ChevronRight, tr('chess.nav.next', 'Next move'), false],
            [plies.length, Icons.ChevronRight, tr('chess.nav.last', 'Last move'), true],
          ] as const
        ).map(([to, icon, label, double]) => (
          <button
            key={label}
            type="button"
            className={gameIconButton({ variant: 'ghost', size: 'sm' })}
            aria-label={label}
            title={label}
            disabled={to < 0 || to > plies.length || to === ply}
            onClick={() => onGo(to)}
          >
            <Icon size="100" src={icon} />
            {double && <Icon size="100" src={icon} className={css.DoubleChevron} />}
          </button>
        ))}
      </div>
    </div>
  );
}
