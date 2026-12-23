import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Icon, Icons } from 'folds';
import { Chess } from 'chess.js';
import { useMatrixClient } from '../../../hooks/useMatrixClient';
import { getGamesTableGamePath } from '../../../pages/pathUtils';
import { tr } from '../../translation/tr';
import { GameTopBar } from '../ui/GameTopBar';
import { gameIconButton } from '../ui/gameUi.css';
import { ChessBoardView } from './ChessBoardView';
import { Color, destsOf, LEVELS, legalMovesOf, material, replay } from './chessLogic';
import { colorName, resultReason, resultTitle, scoreLine } from './chessText';
import { canTakeBack, ComputerGame, loadGame, outcomeOf, saveGame, takeBack } from './computerGame';
import { Engine } from './engine/engine';
import { useReview } from './engine/useReview';
import { BoardButtons, BoardSettings, GameLayout } from './GameLayout';
import { MoveList, useHistoryNav } from './MoveList';
import { PlayerBar, usePerson } from './PlayerBar';
import { useChessPrefs } from './prefs';
import { EvalBar, ReviewPanel } from './ReviewPanel';
import { playSound, soundOfMove } from './sounds';
import * as css from './chess.css';

const other = (c: Color): Color => (c === 'white' ? 'black' : 'white');
// The computer never answers faster than this, so its moves can be followed.
const MIN_THINK_MS = 450;

export function ComputerGameScreen() {
  const mx = useMatrixClient();
  const navigate = useNavigate();
  const me = usePerson(mx.getUserId() ?? undefined);
  const [prefs, setPrefs] = useChessPrefs();
  const [game, setGame] = useState<ComputerGame | undefined>(loadGame);
  const [thinking, setThinking] = useState(false);
  const [flipped, setFlipped] = useState(false);
  const [settings, setSettings] = useState(false);
  const [confirmResign, setConfirmResign] = useState(false);
  const [resultOpen, setResultOpen] = useState(true);
  const [sync, setSync] = useState(0);
  const engine = useRef<Engine>();

  useEffect(() => {
    if (!game) navigate(getGamesTableGamePath('chess'), { replace: true });
  }, [game, navigate]);

  useEffect(() => {
    engine.current = new Engine();
    return () => engine.current?.terminate();
  }, []);

  const update = (next: ComputerGame) => {
    saveGame(next);
    setGame(next);
  };

  const movesKey = game?.moves.join(' ') ?? '';
  const { fens, plies } = useMemo(() => replay(movesKey ? movesKey.split(' ') : []), [movesKey]);
  const nav = useHistoryNav(plies.length);
  const review = useReview(fens, plies);
  const outcome = game ? outcomeOf(game) : undefined;
  const liveFen = fens[fens.length - 1];
  const turn: Color = liveFen.split(' ')[1] === 'b' ? 'black' : 'white';
  const computerTurn = Boolean(game && !outcome && turn !== game.color);

  // Sounds for each new move.
  const heard = useRef(plies.length);
  useEffect(() => {
    if (plies.length > heard.current && prefs.sound)
      playSound(soundOfMove(plies[plies.length - 1].san));
    heard.current = plies.length;
  }, [plies, prefs.sound]);
  const ended = Boolean(outcome);
  useEffect(() => {
    if (ended) {
      setResultOpen(true);
      if (prefs.sound) playSound('end');
    }
    // Only when the game ends, not when the sound setting changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ended]);

  // The computer's move: a search at the level's strength, or now and then (on the first
  // levels) any legal move, so a beginner can win.
  useEffect(() => {
    if (!game || !computerTurn || !engine.current) return undefined;
    let cancelled = false;
    const level = LEVELS[game.level - 1];
    const started = performance.now();
    setThinking(true);
    (async () => {
      let uci: string | undefined;
      if (Math.random() < level.blunder) {
        const legal = legalMovesOf(liveFen);
        const pick = legal[Math.floor(Math.random() * legal.length)];
        uci = pick && `${pick.from}${pick.to}${pick.promotion ?? ''}`;
      } else {
        const found = await engine.current?.search(liveFen, {
          skill: level.skill,
          depth: level.depth,
          movetime: level.movetime,
        });
        uci = found?.bestmove;
      }
      const wait = MIN_THINK_MS - (performance.now() - started);
      if (wait > 0)
        await new Promise((r) => {
          setTimeout(r, wait);
        });
      if (cancelled || !uci) return;
      const chess = new Chess(liveFen);
      try {
        const move = chess.move({ from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci[4] });
        update({ ...game, moves: [...game.moves, move.san] });
      } catch {
        // A move for a position that's gone (a takeback): the effect runs again for the new one.
      }
      setThinking(false);
    })();
    return () => {
      cancelled = true;
      setThinking(false);
    };
    // The game's moves decide it; `update` and the level are fixed for a given position.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [liveFen, computerTurn]);

  if (!game) return null;

  const myColor = game.color;
  const orientation: Color = flipped ? other(myColor) : myColor;
  const fen = fens[nav.ply];
  const lastPly = nav.ply > 0 ? plies[nav.ply - 1] : undefined;
  const { taken, ahead } = material(fen);
  const myTurn = !outcome && turn === myColor;
  const winner = outcome?.winner ?? null;
  const reviewing = Boolean(outcome) && review.status !== 'idle';
  const best = reviewing ? review.best[nav.ply] : undefined;
  const computerName = tr('chess.computer_name', 'Stockfish · level {{level}}', {
    level: game.level,
  });
  const names = {
    white: myColor === 'white' ? me.name : computerName,
    black: myColor === 'black' ? me.name : computerName,
  };

  const onMove = (from: string, to: string, promotion?: string) => {
    if (!myTurn || !nav.live) return;
    const chess = new Chess(liveFen);
    try {
      const move = chess.move({ from, to, promotion: promotion ?? 'q' });
      update({ ...game, moves: [...game.moves, move.san] });
    } catch {
      setSync((n) => n + 1);
    }
  };

  const newGame = (color: Color) => {
    engine.current?.newGame();
    setResultOpen(true);
    update({ moves: [], color, level: game.level });
  };

  const bar = (color: Color) => (
    <PlayerBar
      name={color === myColor ? me.name : computerName}
      avatar={color === myColor ? me.avatar : undefined}
      computer={color !== myColor}
      color={color}
      taken={taken[color]}
      ahead={ahead[color]}
      active={!outcome && turn === color}
      badge={
        color !== myColor && thinking ? (
          <span className={css.Thinking}>{tr('chess.thinking', 'thinking…')}</span>
        ) : undefined
      }
    />
  );

  let overlayTitle = '';
  if (winner === myColor) overlayTitle = tr('chess.you_won', 'You won!');
  else if (winner) overlayTitle = tr('chess.you_lost', 'The computer won');

  let status: string;
  let statusSub: string | undefined;
  if (outcome) {
    status = resultTitle(winner);
    statusSub = resultReason(winner ? outcome.reason : 'draw', winner ? undefined : outcome.reason);
  } else if (myTurn) {
    status = tr('chess.status.your_move', 'Your move');
    if (new Chess(liveFen).inCheck()) statusSub = tr('table_games.check', 'Check');
  } else status = tr('chess.status.computer_thinking', 'The computer is thinking');
  overlayTitle ||= status;

  const board = (
    <>
      <ChessBoardView
        key={sync}
        fen={fen}
        orientation={orientation}
        myColor={!outcome && nav.live ? myColor : undefined}
        dests={myTurn && nav.live ? destsOf(legalMovesOf(liveFen)) : undefined}
        lastMove={lastPly ? { from: lastPly.from, to: lastPly.to } : null}
        check={new Chess(fen).inCheck()}
        premove
        isPromotion={(from, to) =>
          new Chess(liveFen).get(from as never)?.type === 'p' && (to[1] === '8' || to[1] === '1')
        }
        onMove={onMove}
        arrows={best ? [{ from: best.slice(0, 2), to: best.slice(2, 4) }] : undefined}
        theme={prefs.theme}
        coordinates={prefs.coordinates}
      />
      {outcome && resultOpen && nav.live && (
        <div className={css.BoardOverlay}>
          <div className={css.OverlayCard} data-result>
            <button
              type="button"
              className={`${gameIconButton({ variant: 'ghost', size: 'sm' })} ${css.OverlayClose}`}
              aria-label={tr('chess.close', 'Close')}
              onClick={() => setResultOpen(false)}
            >
              <Icon size="100" src={Icons.Cross} />
            </button>
            <h2 className={css.OverlayTitle}>{overlayTitle}</h2>
            {statusSub && <p className={css.Muted}>{statusSub}</p>}
            <div className={css.OverlayActions}>
              <button
                type="button"
                className={css.BigPrimary}
                onClick={() => newGame(other(myColor))}
              >
                {tr('chess.play_again', 'Play again as {{color}}', {
                  color: colorName(other(myColor)).toLowerCase(),
                })}
              </button>
              {plies.length >= 2 && (
                <button
                  type="button"
                  className={css.Button}
                  onClick={() => {
                    setResultOpen(false);
                    if (review.status === 'idle') review.start();
                  }}
                >
                  {tr('chess.review.start', 'Review the game')}
                </button>
              )}
              <button
                type="button"
                className={css.GhostButton}
                onClick={() => navigate(getGamesTableGamePath('chess'))}
              >
                {tr('chess.change_level', 'Change level')}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );

  const side = (
    <>
      <div className={css.Controls}>
        <div className={css.StatusCard} data-turn={myTurn} aria-live="polite">
          <div>
            <p className={css.StatusTitle}>{status}</p>
            {statusSub && <p className={css.StatusSub}>{statusSub}</p>}
          </div>
          {!nav.live && (
            <button type="button" className={css.SmallButton} onClick={() => nav.go(plies.length)}>
              {tr('chess.back_to_game', 'Back to the game')}
            </button>
          )}
        </div>
        <div className={css.ActionRow}>
          {!outcome && (
            <button
              type="button"
              className={css.SmallButton}
              disabled={!canTakeBack(game) || thinking}
              onClick={() => update(takeBack(game))}
            >
              <Icon size="100" src={Icons.ArrowGoLeft} />
              {tr('chess.takeback_short', 'Takeback')}
            </button>
          )}
          {!outcome &&
            (confirmResign ? (
              <>
                <button
                  type="button"
                  className={css.SmallDanger}
                  onClick={() => {
                    setConfirmResign(false);
                    update({ ...game, resigned: true });
                  }}
                >
                  {tr('chess.resign_confirm', 'Yes, resign')}
                </button>
                <button
                  type="button"
                  className={css.SmallGhost}
                  onClick={() => setConfirmResign(false)}
                >
                  {tr('chess.keep', 'Keep playing')}
                </button>
              </>
            ) : (
              <button
                type="button"
                className={css.SmallButton}
                onClick={() => setConfirmResign(true)}
              >
                <Icon size="100" src={Icons.Flag} />
                {tr('chess.resign', 'Resign')}
              </button>
            ))}
          {outcome && (
            <button
              type="button"
              className={css.SmallPrimary}
              onClick={() => newGame(other(myColor))}
            >
              {tr('chess.new_game', 'New game')}
            </button>
          )}
        </div>
      </div>
      <MoveList
        plies={plies}
        ply={nav.ply}
        onGo={nav.go}
        judgements={reviewing ? review.judgements : undefined}
        result={outcome ? scoreLine(winner, 'over') : undefined}
      />
      {outcome && (
        <ReviewPanel
          review={review}
          fens={fens}
          plies={plies}
          ply={nav.ply}
          onGo={nav.go}
          names={names}
        />
      )}
    </>
  );

  return (
    <main className={css.GamePage}>
      <GameTopBar
        title={tr('chess.vs_computer', 'Against the computer')}
        subtitle={tr('chess.lobby.level', 'Level {{level}}', { level: game.level })}
        onBack={() => navigate(getGamesTableGamePath('chess'))}
      >
        <BoardButtons onFlip={() => setFlipped((f) => !f)} onSettings={() => setSettings(true)} />
      </GameTopBar>
      <GameLayout
        top={bar(other(orientation))}
        bottom={bar(orientation)}
        board={board}
        evalBar={
          reviewing ? (
            <EvalBar evaluation={review.evals[nav.ply]} orientation={orientation} />
          ) : undefined
        }
        side={side}
      />
      {settings && (
        <BoardSettings prefs={prefs} onChange={setPrefs} onClose={() => setSettings(false)} />
      )}
    </main>
  );
}
