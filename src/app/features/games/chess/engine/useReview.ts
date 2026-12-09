import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Chess } from 'chess.js';
import { Evaluation, judge, Judgement, Ply } from '../chessLogic';
import { Engine } from './engine';

// Each position of a finished game gets a short search: enough to tell a blunder from a good
// move in a few seconds for a whole game, on a phone too.
const DEPTH = 14;
const MOVETIME = 350;
export const MATED = 100_000;

export type Review = {
  status: 'idle' | 'running' | 'done';
  progress: number;
  // By ply: the evaluation of the position after it (0 is the start) and the engine's move there.
  evals: (Evaluation | undefined)[];
  best: (string | undefined)[];
  judgements: (Judgement | null)[];
  start: () => void;
};

function terminal(fen: string): Evaluation | undefined {
  const chess = new Chess(fen);
  if (chess.isCheckmate()) return { cp: chess.turn() === 'w' ? -MATED : MATED };
  if (chess.isDraw() || chess.isStalemate()) return { cp: 0 };
  return undefined;
}

/** The engine's look at a finished game, started on demand and dropped with the component. */
export function useReview(fens: string[], plies: Ply[]): Review {
  const [status, setStatus] = useState<Review['status']>('idle');
  const [evals, setEvals] = useState<(Evaluation | undefined)[]>([]);
  const [best, setBest] = useState<(string | undefined)[]>([]);
  const engine = useRef<Engine>();
  const run = useRef(0);
  const key = fens.join('|');

  useEffect(() => {
    // Another game (a rematch, a takeback in a computer game): the old review no longer fits.
    run.current += 1;
    setStatus('idle');
    setEvals([]);
    setBest([]);
    engine.current?.stop();
  }, [key]);

  useEffect(
    () => () => {
      run.current += 1;
      engine.current?.terminate();
      engine.current = undefined;
    },
    []
  );

  const start = useCallback(() => {
    run.current += 1;
    const mine = run.current;
    engine.current ??= new Engine();
    const sf = engine.current;
    sf.newGame();
    setStatus('running');
    setEvals([]);
    setBest([]);
    (async () => {
      for (let i = 0; i < fens.length; i += 1) {
        const end = terminal(fens[i]);
        // One position at a time: the engine searches one at a time anyway.
        const found = end
          ? undefined
          : // eslint-disable-next-line no-await-in-loop
            await sf.search(fens[i], { depth: DEPTH, movetime: MOVETIME });
        if (run.current !== mine) return;
        setEvals((prev) => {
          const next = [...prev];
          next[i] = end ?? found?.evaluation;
          return next;
        });
        setBest((prev) => {
          const next = [...prev];
          next[i] = found?.bestmove;
          return next;
        });
      }
      if (run.current === mine) setStatus('done');
    })();
  }, [fens]);

  const judgements = useMemo(
    () =>
      plies.map((p, i) => {
        const before = evals[i];
        const after = evals[i + 1];
        // A mate found is not a mistake, whatever the curve says.
        if (!before || !after) return null;
        return judge(before, after, p.color);
      }),
    [evals, plies]
  );

  return {
    status,
    progress: fens.length ? evals.filter(Boolean).length / fens.length : 0,
    evals,
    best,
    // By ply number, so judgements[1] is white's first move.
    judgements: [null, ...judgements],
    start,
  };
}
