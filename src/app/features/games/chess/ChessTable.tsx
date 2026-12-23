import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Icon, Icons } from 'folds';
import { Chess } from 'chess.js';
import { useMatrixClient } from '../../../hooks/useMatrixClient';
import { ApiError } from '../../../utils/blazeroomApi';
import { getGamesTableGamePath } from '../../../pages/pathUtils';
import { tr } from '../../translation/tr';
import { GameDialog } from '../ui/GameDialog';
import { useShortScreen } from '../ui/shortScreen';
import { GameTopBar } from '../ui/GameTopBar';
import { gameIconButton } from '../ui/gameUi.css';
import { createTableGamesApi } from '../table-games/api';
import { SeatsSheet } from '../table-games/SeatsSheet';
import { TableSwitcher } from '../table-games/TableSwitcher';
import { shortName } from '../table-games/text';
import { GameTable } from '../table-games/types';
import { ChessBoardView } from './ChessBoardView';
import { clockLabel, Color, colorOfSeat, destsOf, material, replay, speedOf } from './chessLogic';
import {
  chessError,
  colorName,
  resultReason,
  resultTitle,
  scoreLine,
  speedName,
} from './chessText';
import { useReview } from './engine/useReview';
import { BoardButtons, BoardSettings, GameLayout } from './GameLayout';
import { MoveList, useHistoryNav } from './MoveList';
import { ChessClock, PlayerBar, usePerson } from './PlayerBar';
import { useChessPrefs } from './prefs';
import { EvalBar, ReviewPanel } from './ReviewPanel';
import { playSound, soundOfMove } from './sounds';
import * as css from './chess.css';

const other = (c: Color): Color => (c === 'white' ? 'black' : 'white');
const sleep = (ms: number) =>
  new Promise((resolve) => {
    setTimeout(resolve, ms);
  });

/** Who plays which colour: by seat once two are seated, by the creator's choice before. */
function colorsOf(table: GameTable): { white?: string; black?: string } {
  const ids = table.players.map((p) => p.userId);
  if (ids.length >= 2 || table.phase !== 'waiting') return { white: ids[0], black: ids[1] };
  return table.ownerColor === 'b' ? { black: ids[0] } : { white: ids[0] };
}

export function ChessTable({ tableId }: { tableId: string }) {
  const mx = useMatrixClient();
  const navigate = useNavigate();
  const [search] = useSearchParams();
  const inviteToken = search.get('invite') ?? undefined;
  const api = useMemo(() => createTableGamesApi(() => mx.getAccessToken()), [mx]);
  const myId = mx.getUserId() ?? '';
  const [prefs, setPrefs] = useChessPrefs();
  const [table, setTable] = useState<GameTable>();
  // When the shown view arrived, for the clocks.
  const [since, setSince] = useState(0);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  // Bumped when a move is refused, so the board puts the piece back.
  const [sync, setSync] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const short = useShortScreen();
  const [showComments, setShowComments] = useState(false);
  const [sheet, setSheet] = useState(false);
  const [switching, setSwitching] = useState(false);
  const [settings, setSettings] = useState(false);
  const [confirmResign, setConfirmResign] = useState(false);
  const [resultOpen, setResultOpen] = useState(true);
  const [comment, setComment] = useState('');
  const [copied, setCopied] = useState(false);
  const revision = useRef(-1);

  const accept = useCallback((next: GameTable) => {
    if (next.revision < revision.current) return;
    revision.current = next.revision;
    setTable(next);
    setSince(performance.now());
  }, []);

  // Each answer asks for the next change at once (a long poll), so moves show up immediately.
  useEffect(() => {
    let cancelled = false;
    revision.current = -1;
    setTable(undefined);
    const loop = async () => {
      let after: number | undefined;
      while (!cancelled) {
        try {
          // eslint-disable-next-line no-await-in-loop
          const next = await api.get(tableId, after);
          if (cancelled) return;
          if (next.kind !== 'chess') throw new ApiError('not_found', 404);
          accept(next);
          setError('');
          after = next.phase === 'finished' ? undefined : next.revision;
          // A finished game only changes when someone asks for a rematch.
          // eslint-disable-next-line no-await-in-loop
          if (next.phase === 'finished') await sleep(4000);
        } catch (e) {
          if (cancelled) return;
          setError(chessError(e instanceof ApiError ? e.code : undefined));
          after = undefined;
          // eslint-disable-next-line no-await-in-loop
          await sleep(3000);
        }
      }
    };
    loop();
    return () => {
      cancelled = true;
    };
  }, [api, tableId, accept]);

  const run = async (task: () => Promise<GameTable>) => {
    if (busy) return undefined;
    setBusy(true);
    setError('');
    try {
      const result = await task();
      if (result.id === tableId) accept(result);
      return result;
    } catch (e) {
      setError(chessError(e instanceof ApiError ? e.code : undefined));
      setSync((n) => n + 1);
      return undefined;
    } finally {
      setBusy(false);
    }
  };
  const act = (action: Record<string, unknown>) =>
    table ? run(() => api.act(table, action)) : Promise.resolve(undefined);

  const moves = table?.moves ?? [];
  const movesKey = moves.join(' ');
  const { fens, plies } = useMemo(() => replay(movesKey ? movesKey.split(' ') : []), [movesKey]);
  const nav = useHistoryNav(plies.length);
  const finished = table?.phase === 'finished';
  const review = useReview(fens, plies);

  // Sounds for what changed: a move, the start, the end, an offer from the other side.
  const seen = useRef<{ id?: string; moves: number; phase?: string; offers: string }>({
    moves: 0,
    offers: '',
  });
  useEffect(() => {
    if (!table) return;
    const before = seen.current;
    const offers = `${table.drawOffer ?? ''}/${table.takeback ?? ''}`;
    seen.current = { id: table.id, moves: plies.length, phase: table.phase, offers };
    if (before.id !== table.id || !prefs.sound) return;
    if (before.phase === 'waiting' && table.phase === 'play') playSound('start');
    else if (plies.length > before.moves) playSound(soundOfMove(plies[plies.length - 1].san));
    if (before.phase !== 'finished' && table.phase === 'finished') playSound('end');
    const opponentAsks =
      (table.drawOffer !== undefined && table.drawOffer !== table.mySeat) ||
      (table.takeback !== undefined && table.takeback !== table.mySeat);
    if (offers !== before.offers && opponentAsks) playSound('notify');
  }, [table, plies, prefs.sound]);

  useEffect(() => {
    if (finished) setResultOpen(true);
  }, [finished]);

  const white = usePerson(table ? colorsOf(table).white : undefined);
  const black = usePerson(table ? colorsOf(table).black : undefined);

  if (!table)
    return (
      <main className={css.GamePage}>
        <GameTopBar
          title={tr('table_games.chess', 'Chess')}
          onBack={() => navigate(getGamesTableGamePath('chess'))}
        />
        <p className={css.Loading} role={error ? 'alert' : undefined}>
          {error || tr('table_games.loading', 'Loading…')}
        </p>
      </main>
    );

  const seats = colorsOf(table);
  const { mySeat } = table;
  let myColor: Color | undefined;
  if (seats.white === myId) myColor = 'white';
  else if (seats.black === myId) myColor = 'black';
  const playing = table.phase === 'play';
  const isPlayer = mySeat >= 0;
  const opponentSeat = mySeat === 0 ? 1 : 0;
  const orientation: Color = flipped ? other(myColor ?? 'white') : myColor ?? 'white';
  const fen = fens[nav.ply];
  const lastPly = nav.ply > 0 ? plies[nav.ply - 1] : undefined;
  const winner: Color | null =
    finished && table.winners?.length === 1 ? colorOfSeat(table.winners[0]) : null;
  const inCheck = new Chess(fen).inCheck();
  const { taken, ahead } = material(fen);
  const names = { white: white.name || '…', black: black.name || '…' };

  // Clocks: the time control's start before the game, then what the server counted.
  const timed = Boolean(table.clock);
  const clockMs = (color: Color) => {
    if (!table.clock) return 0;
    if (!table.clockLeft) return table.clock.initial;
    return table.clockLeft[color === 'white' ? 0 : 1];
  };
  const clockOn = (color: Color) =>
    playing && table.clockRunning === true && colorOfSeat(table.turn ?? 0) === color;
  const clockFor = (color: Color) =>
    timed ? (
      <ChessClock
        ms={clockMs(color)}
        running={clockOn(color)}
        since={since}
        // The flag fell: ask the server, which ends the game.
        onZero={() => api.get(tableId).then(accept, () => undefined)}
        onLow={() => prefs.sound && color === myColor && playSound('low')}
      />
    ) : undefined;

  const bar = (color: Color) => {
    const person = color === 'white' ? white : black;
    const userId = seats[color];
    return (
      <PlayerBar
        name={userId ? person.name : tr('chess.waiting_opponent', 'Waiting for an opponent…')}
        avatar={person.avatar}
        color={color}
        taken={taken[color]}
        ahead={ahead[color]}
        active={playing && colorOfSeat(table.turn ?? 0) === color}
        badge={winner === color ? <span className={css.WinBadge}>1</span> : undefined}
        clock={clockFor(color)}
      />
    );
  };

  const myTurn = playing && isPlayer && table.turn === mySeat;
  // Leave room for the action in an offer. The full name stays on the player bar.
  const opponent = myColor === 'white' ? names.black : names.white;
  const opponentName =
    short && opponent.length > 14 ? `${Array.from(opponent).slice(0, 13).join('')}…` : opponent;
  let status: string;
  let statusSub: string | undefined;
  if (table.phase === 'waiting') {
    status =
      table.players.length < 2
        ? tr('chess.status.waiting', 'Waiting for an opponent')
        : tr('chess.status.ready', 'Both players are here');
    if (table.players.length === 2)
      statusSub =
        table.ownerId === myId
          ? tr('chess.status.start_hint', 'Start the game when you’re ready.')
          : tr('chess.status.owner_starts', '{{name}} starts the game.', {
              name: shortName(table.ownerId),
            });
  } else if (playing) {
    if (myTurn) status = tr('chess.status.your_move', 'Your move');
    else if (isPlayer)
      status = tr('chess.status.their_move', '{{name}} is thinking', {
        name: opponentName,
      });
    else
      status = tr('chess.status.to_move', '{{color}} to move', {
        color: colorName(colorOfSeat(table.turn ?? 0)),
      });
    if (timed && !table.clockRunning)
      statusSub = tr('chess.status.clock_starts', 'The clocks start after each side’s first move.');
    if (table.check && nav.live) statusSub = tr('table_games.check', 'Check');
  } else {
    status = resultTitle(winner, table.result);
    statusSub = resultReason(table.result, table.drawReason);
  }

  const asked = (kind: 'draw' | 'takeback') => table.asked?.[kind]?.[mySeat] === moves.length;
  const theyOfferDraw = playing && isPlayer && table.drawOffer === opponentSeat;
  const theyAskTakeback = playing && isPlayer && table.takeback === opponentSeat;
  const iOfferDraw = playing && isPlayer && table.drawOffer === mySeat;
  const iAskTakeback = playing && isPlayer && table.takeback === mySeat;

  const getLink = async () =>
    `${window.location.origin}${getGamesTableGamePath(
      'chess',
      table.id
    )}?invite=${encodeURIComponent(await api.inviteLink(table.id))}`;
  const canJoin = table.phase === 'waiting' && !isPlayer && table.players.length < table.capacity;
  const rematch = () =>
    run(() => api.rematch(table.id)).then((next) => {
      if (next) navigate(getGamesTableGamePath('chess', next.id));
    });

  const waitingCard = table.phase === 'waiting' && (
    <div className={css.BoardOverlay}>
      <div className={css.OverlayCard}>
        <span className={css.SpeedBadge} data-speed={speedOf(table.clock)}>
          <strong>{clockLabel(table.clock)}</strong>
          <span>{speedName(speedOf(table.clock))}</span>
        </span>
        <h2 className={css.OverlayTitle}>{status}</h2>
        {statusSub && <p className={css.Muted}>{statusSub}</p>}
        <div className={css.OverlayActions}>
          {canJoin && (
            <button
              type="button"
              className={css.BigPrimary}
              disabled={busy}
              onClick={() => run(() => api.join(table.id, inviteToken))}
            >
              {tr('chess.join_as', 'Play as {{color}}', {
                color: colorName(seats.white ? 'black' : 'white').toLowerCase(),
              })}
            </button>
          )}
          {table.ownerId === myId && table.players.length === 2 && (
            <button
              type="button"
              className={css.BigPrimary}
              disabled={busy}
              onClick={() => act({ type: 'start' })}
            >
              {tr('chess.start', 'Start the game')}
            </button>
          )}
          {isPlayer && (
            <div className={css.ButtonRow}>
              <button
                type="button"
                className={css.Button}
                onClick={async () => {
                  try {
                    await navigator.clipboard.writeText(await getLink());
                    setCopied(true);
                    setTimeout(() => setCopied(false), 2000);
                  } catch (e) {
                    setError(chessError(e instanceof ApiError ? e.code : undefined));
                  }
                }}
              >
                <Icon size="100" src={copied ? Icons.Check : Icons.Link} />
                {copied ? tr('chess.copied', 'Link copied') : tr('chess.copy_link', 'Copy link')}
              </button>
              <button type="button" className={css.Button} onClick={() => setSheet(true)}>
                <Icon size="100" src={Icons.Plus} />
                {tr('chess.invite', 'Invite')}
              </button>
            </div>
          )}
          {table.ownerId === myId ? (
            <button
              type="button"
              className={css.GhostButton}
              disabled={busy}
              onClick={() =>
                act({ type: 'cancel' }).then(() => navigate(getGamesTableGamePath('chess')))
              }
            >
              {tr('chess.cancel', 'Cancel game')}
            </button>
          ) : (
            isPlayer && (
              <button
                type="button"
                className={css.GhostButton}
                disabled={busy}
                onClick={() => act({ type: 'leave' })}
              >
                {tr('chess.leave', 'Leave')}
              </button>
            )
          )}
        </div>
      </div>
    </div>
  );

  const resultCard = finished && resultOpen && nav.live && (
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
        <h2 className={css.OverlayTitle}>{status}</h2>
        {statusSub && <p className={css.Muted}>{statusSub}</p>}
        <div className={css.OverlayActions}>
          {isPlayer && table.result !== 'cancelled' && (
            <button type="button" className={css.BigPrimary} disabled={busy} onClick={rematch}>
              {table.rematchId
                ? tr('chess.rematch_join', 'Go to the rematch')
                : tr('chess.rematch', 'Rematch')}
            </button>
          )}
          {!isPlayer && table.rematchId && (
            <button
              type="button"
              className={css.BigPrimary}
              onClick={() => navigate(getGamesTableGamePath('chess', table.rematchId))}
            >
              {tr('chess.rematch_watch', 'Watch the rematch')}
            </button>
          )}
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
            {tr('chess.new_game', 'New game')}
          </button>
        </div>
      </div>
    </div>
  );

  const reviewing = finished && review.status !== 'idle';
  const best = reviewing ? review.best[nav.ply] : undefined;

  const board = (
    <>
      <ChessBoardView
        key={sync}
        fen={fen}
        orientation={orientation}
        myColor={playing && nav.live ? myColor : undefined}
        dests={myTurn ? destsOf(table.legalMoves ?? []) : undefined}
        lastMove={lastPly ? { from: lastPly.from, to: lastPly.to } : null}
        check={inCheck}
        premove
        isPromotion={(from, to) => {
          const piece = new Chess(fens[fens.length - 1]).get(from as never);
          return piece?.type === 'p' && (to[1] === '8' || to[1] === '1');
        }}
        onMove={(from, to, promotion) => {
          if (!nav.live) return;
          act({ type: 'move', from, to, ...(promotion ? { promotion } : {}) });
        }}
        arrows={best ? [{ from: best.slice(0, 2), to: best.slice(2, 4) }] : undefined}
        theme={prefs.theme}
        coordinates={prefs.coordinates}
      />
      {waitingCard}
      {resultCard}
    </>
  );

  const offers = (
    <>
      {theyOfferDraw && (
        <div className={css.Offer} role="alert">
          <span>{tr('chess.offer.draw', '{{name}} offers a draw', { name: opponentName })}</span>
          <div className={css.ButtonRow}>
            <button
              type="button"
              className={css.SmallPrimary}
              disabled={busy}
              onClick={() => act({ type: 'draw_accept' })}
            >
              {tr('chess.accept', 'Accept')}
            </button>
            <button
              type="button"
              className={css.SmallButton}
              disabled={busy}
              onClick={() => act({ type: 'draw_decline' })}
            >
              {tr('chess.decline', 'Decline')}
            </button>
          </div>
        </div>
      )}
      {theyAskTakeback && (
        <div className={css.Offer} role="alert">
          <span>
            {tr('chess.offer.takeback', '{{name}} asks to take a move back', {
              name: opponentName,
            })}
          </span>
          <div className={css.ButtonRow}>
            <button
              type="button"
              className={css.SmallPrimary}
              disabled={busy}
              onClick={() => act({ type: 'takeback_accept' })}
            >
              {tr('chess.accept', 'Accept')}
            </button>
            <button
              type="button"
              className={css.SmallButton}
              disabled={busy}
              onClick={() => act({ type: 'takeback_decline' })}
            >
              {tr('chess.decline', 'Decline')}
            </button>
          </div>
        </div>
      )}
      {iOfferDraw && (
        <p className={css.Pending}>
          {tr('chess.offer.draw_sent', 'Draw offered. Waiting for an answer…')}
        </p>
      )}
      {iAskTakeback && (
        <p className={css.Pending}>
          {tr('chess.offer.takeback_sent', 'Takeback asked. Waiting for an answer…')}
        </p>
      )}
    </>
  );

  const actions = playing && isPlayer && (
    <div className={css.ActionRow}>
      {moves.length < 2 ? (
        <button
          type="button"
          className={css.SmallButton}
          disabled={busy}
          onClick={() => act({ type: 'abort' })}
        >
          <Icon size="100" src={Icons.Cross} />
          {tr('chess.abort', 'Abort')}
        </button>
      ) : (
        <>
          <button
            type="button"
            className={css.SmallButton}
            disabled={busy || iOfferDraw || asked('draw')}
            onClick={() => act({ type: 'draw_offer' })}
            title={tr('chess.draw', 'Offer a draw')}
          >
            ½ {tr('chess.draw_short', 'Draw')}
          </button>
          <button
            type="button"
            className={css.SmallButton}
            disabled={busy || iAskTakeback || asked('takeback') || moves.length < mySeat + 1}
            onClick={() => act({ type: 'takeback_offer' })}
            title={tr('chess.takeback', 'Ask to take your last move back')}
          >
            <Icon size="100" src={Icons.ArrowGoLeft} />
            {tr('chess.takeback_short', 'Takeback')}
          </button>
          {confirmResign ? (
            <>
              <button
                type="button"
                className={css.SmallDanger}
                disabled={busy}
                onClick={() => {
                  setConfirmResign(false);
                  act({ type: 'resign' });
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
          )}
        </>
      )}
    </div>
  );

  const commentsTitle = tr('table_games.comments', 'Table comments');
  const comments = (
    <>
      <div className={css.Comments} role="log" aria-label={commentsTitle}>
        {!table.comments.length && (
          <p className={css.Muted}>
            {tr('chess.chat_empty', 'Players and spectators can write here.')}
          </p>
        )}
        {table.comments.map((c) => (
          <p key={c.id} className={css.Comment}>
            <strong>{shortName(c.userId)}</strong> {c.text}
          </p>
        ))}
      </div>
      <form
        className={css.CommentForm}
        onSubmit={(e) => {
          e.preventDefault();
          run(() => api.comment(table.id, comment)).then((r) => {
            if (r) setComment('');
          });
        }}
      >
        <input
          className={css.Input}
          maxLength={500}
          value={comment}
          placeholder={tr('chess.chat_placeholder', 'Write a comment')}
          aria-label={tr('table_games.comment', 'Comment')}
          onChange={(e) => setComment(e.target.value)}
        />
        <button
          type="submit"
          className={gameIconButton({ variant: 'secondary', size: 'md' })}
          disabled={busy || !comment.trim()}
          aria-label={tr('table_games.send', 'Send')}
        >
          <Icon size="100" src={Icons.Send} />
        </button>
      </form>
    </>
  );

  const side = (
    <>
      {error && (
        <p role="alert" className={css.Error}>
          {error}
        </p>
      )}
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
        {offers}
        {actions}
        {finished && isPlayer && !resultOpen && table.result !== 'cancelled' && (
          <div className={css.ActionRow}>
            <button type="button" className={css.SmallPrimary} disabled={busy} onClick={rematch}>
              {table.rematchId
                ? tr('chess.rematch_join', 'Go to the rematch')
                : tr('chess.rematch', 'Rematch')}
            </button>
            <button
              type="button"
              className={css.SmallButton}
              onClick={() => navigate(getGamesTableGamePath('chess'))}
            >
              {tr('chess.new_game', 'New game')}
            </button>
          </div>
        )}
      </div>
      <MoveList
        plies={plies}
        ply={nav.ply}
        onGo={nav.go}
        judgements={reviewing ? review.judgements : undefined}
        result={finished ? scoreLine(winner, table.result) : undefined}
      />
      {finished && (
        <ReviewPanel
          review={review}
          fens={fens}
          plies={plies}
          ply={nav.ply}
          onGo={nav.go}
          names={names}
        />
      )}
      {!short && (
        <section className={css.Card} aria-labelledby="chess-chat">
          <h3 id="chess-chat" className={css.CardTitle}>
            {commentsTitle}
          </h3>
          {comments}
        </section>
      )}
    </>
  );

  return (
    <main className={css.GamePage}>
      <GameTopBar
        title={seats.white && seats.black ? `${names.white} vs ${names.black}` : table.name}
        subtitle={`${speedName(speedOf(table.clock))} · ${clockLabel(table.clock)}`}
        onBack={() => navigate(getGamesTableGamePath('chess'))}
      >
        {short && (
          <button
            type="button"
            className={gameIconButton({ variant: 'ghost', size: 'md' })}
            aria-label={commentsTitle}
            title={commentsTitle}
            onClick={() => setShowComments(true)}
          >
            <Icon size="200" src={Icons.Message} />
          </button>
        )}
        <BoardButtons onFlip={() => setFlipped((f) => !f)} onSettings={() => setSettings(true)} />
        <button type="button" className={css.SmallButton} onClick={() => setSwitching(true)}>
          {tr('games.switch.title', 'Switch table')}
        </button>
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
      {short && showComments && (
        <GameDialog title={commentsTitle} onClose={() => setShowComments(false)}>
          {comments}
        </GameDialog>
      )}
      {settings && (
        <BoardSettings prefs={prefs} onChange={setPrefs} onClose={() => setSettings(false)} />
      )}
      {sheet && (
        <SeatsSheet
          table={table}
          busy={busy}
          isOwner={table.ownerId === myId}
          onAct={(action) => run(() => api.act(table, action))}
          getLink={getLink}
          onSwitchTable={() => {
            setSheet(false);
            setSwitching(true);
          }}
          onClose={() => setSheet(false)}
          nameOf={shortName}
          seatsOnly
        />
      )}
      {switching && (
        <TableSwitcher
          api={api}
          table={table}
          myId={myId}
          nameOf={shortName}
          onClose={() => setSwitching(false)}
          onGo={(id) => {
            setSwitching(false);
            navigate(getGamesTableGamePath('chess', id));
          }}
        />
      )}
    </main>
  );
}
