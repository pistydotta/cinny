import React, { useLayoutEffect, useRef } from 'react';
import { Color } from './chessLogic';
import * as css from './chess.css';

const ROLES: Record<string, string> = {
  p: 'pawn',
  n: 'knight',
  b: 'bishop',
  r: 'rook',
  q: 'queen',
  k: 'king',
};

// One piece outside the board, drawn by the board's own piece set (chessground's `cg-wrap
// piece` rules), so captured pieces and the promotion picker match the board. The <piece>
// element is made by hand: React warns about tags it doesn't know.
export function PieceIcon({ piece, color, size }: { piece: string; color: Color; size?: string }) {
  const wrap = useRef<HTMLSpanElement>(null);
  useLayoutEffect(() => {
    const el = wrap.current;
    if (!el) return;
    if (!el.firstElementChild) el.appendChild(document.createElement('piece'));
    el.firstElementChild?.setAttribute('class', `${ROLES[piece] ?? piece} ${color}`);
  }, [piece, color]);
  return (
    <span
      ref={wrap}
      className={`cg-wrap ${css.PieceIcon}`}
      style={size ? { width: size, height: size } : undefined}
      aria-hidden
    />
  );
}
