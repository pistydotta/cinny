import React from 'react';
import { tr } from '../../translation/tr';
import {
  Color,
  Evaluation,
  evalPercent,
  evalText,
  Judgement,
  Ply,
  uciToSan,
  winChance,
} from './chessLogic';
import { Review } from './engine/useReview';
import * as css from './chess.css';

/** White's share beside the board, from the bottom when white is at the bottom. */
export function EvalBar({
  evaluation,
  orientation,
}: {
  evaluation?: Evaluation;
  orientation: Color;
}) {
  const white = evalPercent(evaluation);
  const text = evalText(evaluation);
  return (
    <div
      className={css.EvalBar}
      data-flipped={orientation === 'black'}
      role="img"
      aria-label={tr('chess.review.eval', 'Evaluation {{value}}', { value: text || '—' })}
    >
      <div className={css.EvalFill} style={{ height: `${white}%` }} />
      <span className={css.EvalLabel} data-white={white >= 50}>
        {text}
      </span>
    </div>
  );
}

const W = 300;
const H = 64;

// The game's evaluation over time; a click goes to that move.
function EvalGraph({
  evals,
  judgements,
  ply,
  onGo,
}: {
  evals: (Evaluation | undefined)[];
  judgements: (Judgement | null)[];
  ply: number;
  onGo: (ply: number) => void;
}) {
  const n = Math.max(1, evals.length - 1);
  const x = (i: number) => (i / n) * W;
  const y = (e?: Evaluation) => (1 - (winChance(e ?? { cp: 0 }) + 1) / 2) * H;
  const points = evals.map((e, i) => `${x(i)},${y(e)}`).join(' ');
  // The plies with a mistake or a blunder, dotted on the line.
  const marked = judgements.reduce<number[]>(
    (all, j, at) => (j && j !== 'inaccuracy' ? [...all, at] : all),
    []
  );
  return (
    <svg
      className={css.Graph}
      viewBox={`0 0 ${W} ${H}`}
      preserveAspectRatio="none"
      role="img"
      aria-label={tr('chess.review.graph', 'Evaluation through the game')}
      onClick={(e) => {
        const box = e.currentTarget.getBoundingClientRect();
        onGo(Math.round(((e.clientX - box.left) / box.width) * n));
      }}
    >
      <rect className={css.GraphBlack} x={0} y={0} width={W} height={H} />
      <polygon className={css.GraphWhite} points={`0,${H} ${points} ${x(evals.length - 1)},${H}`} />
      <line className={css.GraphMid} x1={0} x2={W} y1={H / 2} y2={H / 2} />
      <line className={css.GraphCursor} x1={x(ply)} x2={x(ply)} y1={0} y2={H} />
      {marked.map((at) => (
        <circle
          key={at}
          className={css.GraphDot}
          data-judgement={judgements[at] ?? undefined}
          cx={x(at)}
          cy={y(evals[at])}
          r={3}
        />
      ))}
    </svg>
  );
}

const NAMES: Record<Judgement, () => string> = {
  inaccuracy: () => tr('chess.review.inaccuracy', 'Inaccuracy'),
  mistake: () => tr('chess.review.mistake', 'Mistake'),
  blunder: () => tr('chess.review.blunder', 'Blunder'),
};

export function ReviewPanel({
  review,
  fens,
  plies,
  ply,
  onGo,
  names,
}: {
  review: Review;
  fens: string[];
  plies: Ply[];
  ply: number;
  onGo: (ply: number) => void;
  names: { white: string; black: string };
}) {
  if (plies.length < 2) return null;
  if (review.status === 'idle')
    return (
      <div className={css.ReviewCard}>
        <h3 className={css.CardTitle}>{tr('chess.review.title', 'Game review')}</h3>
        <p className={css.Muted}>
          {tr(
            'chess.review.hint',
            'Stockfish looks at every move on your device and marks inaccuracies, mistakes and blunders, with the better move.'
          )}
        </p>
        <button type="button" className={css.PrimaryButton} onClick={review.start}>
          {tr('chess.review.start', 'Review the game')}
        </button>
      </div>
    );

  const count = (color: 'w' | 'b', j: Judgement) =>
    plies.filter((p, i) => p.color === color && review.judgements[i + 1] === j).length;
  const current = review.judgements[ply];
  const better = ply > 0 && current ? review.best[ply - 1] : undefined;
  const betterSan = better ? uciToSan(fens[ply - 1], better) : undefined;

  return (
    <div className={css.ReviewCard}>
      <h3 className={css.CardTitle}>{tr('chess.review.title', 'Game review')}</h3>
      {review.status === 'running' && (
        <div
          className={css.Progress}
          role="progressbar"
          aria-valuenow={Math.round(review.progress * 100)}
          aria-valuemin={0}
          aria-valuemax={100}
        >
          <div style={{ width: `${review.progress * 100}%` }} />
        </div>
      )}
      <EvalGraph evals={review.evals} judgements={review.judgements} ply={ply} onGo={onGo} />
      {review.status === 'done' && (
        <table className={css.ReviewTable}>
          <thead>
            <tr>
              <th aria-label={tr('chess.review.player', 'Player')} />
              {(['inaccuracy', 'mistake', 'blunder'] as Judgement[]).map((j) => (
                <th key={j} data-judgement={j}>
                  {NAMES[j]()}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {(['w', 'b'] as const).map((c) => (
              <tr key={c}>
                <th scope="row" title={c === 'w' ? names.white : names.black}>
                  {c === 'w' ? names.white : names.black}
                </th>
                {(['inaccuracy', 'mistake', 'blunder'] as Judgement[]).map((j) => (
                  <td key={j}>{count(c, j)}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      )}
      {current && (
        <p className={css.ReviewNote} data-judgement={current}>
          <strong>
            {plies[ply - 1].san}: {NAMES[current]()}
          </strong>
          {betterSan && (
            <span>
              {' · '}
              {tr('chess.review.better', 'Better was {{move}}', { move: betterSan })}
            </span>
          )}
        </p>
      )}
    </div>
  );
}
