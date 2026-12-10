import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Icon, Icons } from 'folds';
import { useMatrixClient } from '../../../hooks/useMatrixClient';
import { ApiError } from '../../../utils/blazeroomApi';
import {
  getGamesChessComputerPath,
  getGamesPath,
  getGamesTableGamePath,
} from '../../../pages/pathUtils';
import { tr } from '../../translation/tr';
import { InviteList } from '../invite/InviteList';
import { invitesOf } from '../invite/gameInvites';
import { useGameInvites } from '../invite/useGameInvites';
import { InviteOnlyToggle } from '../invite/InviteOnlyToggle';
import { GameTopBar } from '../ui/GameTopBar';
import { PeopleStack } from '../ui/PeopleStack';
import { createTableGamesApi } from '../table-games/api';
import { rulesText, shortName } from '../table-games/text';
import { TableSummary } from '../table-games/types';
import { clockLabel, Color, LEVELS, speedOf, TIME_CONTROLS, TimeControl } from './chessLogic';
import { chessError, colorName, controlExplained, speedName } from './chessText';
import { ComputerGame, loadGame, outcomeOf, saveGame } from './computerGame';
import { PieceIcon } from './PieceIcon';
import * as css from './chess.css';

type ColorChoice = 'white' | 'random' | 'black';

const levelName = (level: number) =>
  [
    tr('chess.level.1', 'Just learned the moves'),
    tr('chess.level.2', 'Beginner'),
    tr('chess.level.3', 'Casual'),
    tr('chess.level.4', 'Club player'),
    tr('chess.level.5', 'Strong club player'),
    tr('chess.level.6', 'Expert'),
    tr('chess.level.7', 'Master'),
    tr('chess.level.8', 'Stockfish at full strength'),
  ][level - 1];

const controlKey = (c: TimeControl | null) => (c ? `${c.minutes}+${c.increment}` : 'none');
// Ten minutes each: the default of the big sites, long enough for someone who rarely plays.
const STANDARD: TimeControl = { minutes: 10, increment: 0 };

// Three big buttons with the king in each colour: the one choice most people make.
function ColorPick({
  id,
  value,
  onChange,
}: {
  id: string;
  value: ColorChoice;
  onChange: (c: ColorChoice) => void;
}) {
  const options: { value: ColorChoice; name: string }[] = [
    { value: 'white', name: tr('chess.white', 'White') },
    { value: 'random', name: tr('chess.random', 'Random') },
    { value: 'black', name: tr('chess.black', 'Black') },
  ];
  return (
    <div className={css.Field}>
      <span id={id} className={css.FieldLabel}>
        {tr('chess.lobby.color', 'I play')}
      </span>
      <div className={css.ColorRow} role="radiogroup" aria-labelledby={id}>
        {options.map((o) => (
          <button
            key={o.value}
            type="button"
            role="radio"
            aria-checked={value === o.value}
            className={css.ColorTile}
            onClick={() => onChange(o.value)}
          >
            <span className={css.ColorKings} aria-hidden>
              {o.value !== 'black' && <PieceIcon piece="k" color="white" />}
              {o.value !== 'white' && <PieceIcon piece="k" color="black" />}
            </span>
            {o.name}
          </button>
        ))}
      </div>
    </div>
  );
}

export function ChessLobby() {
  const mx = useMatrixClient();
  const navigate = useNavigate();
  const api = useMemo(() => createTableGamesApi(() => mx.getAccessToken()), [mx]);
  const myId = mx.getUserId() ?? '';
  const { invites } = useGameInvites();
  const [tables, setTables] = useState<TableSummary[]>();
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  // Most people here play now and then: pick a colour and one button makes a standard game;
  // the clock and invite-only wait behind "Choose the time".
  const [custom, setCustom] = useState(false);
  const [control, setControl] = useState<TimeControl | null>(STANDARD);
  const [color, setColor] = useState<ColorChoice>('random');
  const [inviteOnly, setInviteOnly] = useState(false);
  const resetToStandard = () => {
    setCustom(false);
    setControl(STANDARD);
    setInviteOnly(false);
  };
  const [level, setLevel] = useState(3);
  const [cpuColor, setCpuColor] = useState<ColorChoice>('white');
  const [saved] = useState(loadGame);

  useEffect(() => {
    let cancelled = false;
    let timer: ReturnType<typeof setTimeout>;
    const poll = async () => {
      try {
        const list = await api.list('chess');
        if (!cancelled) setTables(list);
      } catch (e) {
        if (!cancelled) setError(chessError(e instanceof ApiError ? e.code : undefined));
      }
      if (!cancelled) timer = setTimeout(poll, 5000);
    };
    poll();
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [api]);

  const run = async (task: () => Promise<string>) => {
    if (busy) return;
    setBusy(true);
    setError('');
    try {
      navigate(getGamesTableGamePath('chess', await task()));
    } catch (e) {
      setError(chessError(e instanceof ApiError ? e.code : undefined));
    } finally {
      setBusy(false);
    }
  };

  const create = () =>
    run(async () => {
      const label = control ? `${control.minutes}+${control.increment}` : '∞';
      const name = `${shortName(myId)} · ${label}`.slice(0, 40);
      return (await api.createChess(name, { clock: control, color, inviteOnly })).id;
    });

  const playComputer = () => {
    let pick: Color = cpuColor === 'black' ? 'black' : 'white';
    if (cpuColor === 'random') pick = Math.random() < 0.5 ? 'white' : 'black';
    const game: ComputerGame = { moves: [], color: pick, level };
    saveGame(game);
    navigate(getGamesChessComputerPath());
  };

  const open = (tables ?? []).filter((t) => t.phase !== 'finished');
  const waiting = open.filter((t) => t.phase === 'waiting');
  const live = open.filter((t) => t.phase !== 'waiting');
  const recent = (tables ?? []).filter((t) => t.phase === 'finished');
  const canSit = (t: TableSummary) =>
    !t.players.includes(myId) &&
    t.players.length < t.capacity &&
    (!t.inviteOnly || (t.invited ?? []).includes(myId));

  const row = (t: TableSummary) => {
    const mine = t.players.includes(myId);
    const speed = speedOf(t.clock);
    let action: { label: string; primary?: boolean; go: () => void };
    if (t.phase === 'waiting' && canSit(t))
      action = {
        label: tr('chess.lobby.accept', 'Play'),
        primary: true,
        go: () => run(async () => (await api.join(t.id)).id),
      };
    else
      action = {
        label: mine ? tr('chess.lobby.open', 'Open') : tr('chess.lobby.watch', 'Watch'),
        go: () => navigate(getGamesTableGamePath('chess', t.id)),
      };
    // The creator's colour, or the one left for whoever sits down.
    const creatorColor: Color = t.ownerColor === 'b' ? 'black' : 'white';
    let meta: string;
    if (t.phase === 'finished') {
      const seat = t.players.indexOf(myId);
      const winners = t.winners ?? [];
      if (winners.length === 2) meta = tr('chess.lobby.drew', 'Draw');
      else if (winners.includes(seat)) meta = tr('chess.lobby.won', 'You won');
      else meta = tr('chess.lobby.lost', 'You lost');
    } else if (t.phase === 'waiting')
      meta = mine
        ? tr('chess.lobby.yours', 'Your game · waiting for an opponent')
        : tr('chess.lobby.you_play', 'You play {{color}}', {
            color: colorName(creatorColor === 'white' ? 'black' : 'white').toLowerCase(),
          });
    else meta = tr('chess.lobby.playing', 'Being played');
    return (
      <li key={t.id} className={css.TableRow}>
        <span className={css.SpeedBadge} data-speed={speed}>
          <strong>{clockLabel(t.clock)}</strong>
          <span>{speedName(speed)}</span>
        </span>
        <div className={css.RowMain}>
          <span className={css.RowTitle}>
            {t.players.map(shortName).join(' vs ')}
            {t.inviteOnly && (
              <span className={css.Tag}>{tr('chess.lobby.invite_only', 'Invite only')}</span>
            )}
          </span>
          <span className={css.RowMeta}>{meta}</span>
        </div>
        <PeopleStack userIds={t.players} max={2} />
        <button
          type="button"
          className={action.primary ? css.SmallPrimary : css.SmallButton}
          disabled={busy}
          onClick={action.go}
        >
          {action.label}
        </button>
      </li>
    );
  };

  return (
    <main className={css.LobbyPage}>
      <GameTopBar
        title={tr('table_games.chess', 'Chess')}
        subtitle={tr('chess.lobby.subtitle', 'Play a friend or the computer')}
        onBack={() => navigate(getGamesPath())}
      />
      <div className={css.LobbyInner}>
        {error && (
          <p role="alert" className={css.Error}>
            {error}
          </p>
        )}
        <InviteList invites={invitesOf(invites ?? [], ['chess'])} />
        <div className={css.Hero}>
          <section className={css.Card} aria-labelledby="chess-new-game">
            <h2 id="chess-new-game" className={css.CardTitle}>
              <PieceIcon piece="k" color="white" size="28px" />
              {tr('chess.lobby.new_game', 'Play a friend')}
            </h2>
            <ColorPick id="chess-friend-color" value={color} onChange={setColor} />
            {/* What "Create game" makes, in plain words, whether customized or not. */}
            <div className={css.Plan} aria-live="polite">
              <span className={css.SpeedBadge} data-speed={speedOf(control)}>
                <strong>{control ? `${control.minutes}+${control.increment}` : '∞'}</strong>
                <span>{speedName(speedOf(control))}</span>
              </span>
              <div className={css.PlanText}>
                <strong>
                  {custom
                    ? tr('chess.lobby.custom_game', 'Custom game')
                    : tr('chess.lobby.standard_game', 'Standard game')}
                </strong>
                <span>{controlExplained(control)}</span>
                <span>
                  {color === 'random'
                    ? tr('chess.lobby.colors_drawn', 'Colours are drawn at random.')
                    : tr('chess.lobby.you_play_color', 'You play {{color}}.', {
                        color: colorName(color).toLowerCase(),
                      })}
                  {inviteOnly &&
                    ` ${tr('chess.lobby.only_invited', 'Only people you invite can sit.')}`}
                </span>
              </div>
            </div>
            {custom && (
              <div className={css.Custom}>
                <div className={css.Field}>
                  <span className={css.FieldLabel}>
                    {tr('chess.lobby.time_each', 'Time for each player')}
                  </span>
                  <div
                    className={css.TimeGrid}
                    role="radiogroup"
                    aria-label={tr('chess.lobby.time', 'Time control')}
                  >
                    {[...TIME_CONTROLS, null].map((c) => {
                      const key = controlKey(c);
                      return (
                        <button
                          key={key}
                          type="button"
                          role="radio"
                          aria-checked={controlKey(control) === key}
                          className={css.TimeTile}
                          onClick={() => setControl(c)}
                        >
                          <span className={css.TimeValue}>
                            {c ? `${c.minutes} + ${c.increment}` : '∞'}
                          </span>
                          <span className={css.TimeSpeed}>{speedName(speedOf(c))}</span>
                        </button>
                      );
                    })}
                  </div>
                  <span className={css.Muted}>
                    {tr(
                      'chess.lobby.time_help',
                      'The first number is the minutes each player has; the second, the seconds every move gives back.'
                    )}
                  </span>
                </div>
                <InviteOnlyToggle
                  id="chess-invite-only"
                  checked={inviteOnly}
                  onChange={setInviteOnly}
                />
              </div>
            )}
            <button type="button" className={css.BigPrimary} disabled={busy} onClick={create}>
              {tr('chess.lobby.create', 'Create game')}
            </button>
            <button
              type="button"
              className={css.CustomToggle}
              aria-expanded={custom}
              onClick={() => (custom ? resetToStandard() : setCustom(true))}
            >
              <Icon src={custom ? Icons.ArrowGoLeft : Icons.Setting} size="100" />
              {custom
                ? tr('chess.lobby.back_standard', 'Back to the standard game')
                : tr('chess.lobby.customize_time', 'Choose the time')}
            </button>
            <p className={css.Muted}>
              {tr(
                'chess.lobby.create_hint',
                'Your game shows up below for everyone in the community. Invite a friend or send them the link from the game.'
              )}
            </p>
          </section>

          <section className={css.Card} aria-labelledby="chess-computer">
            <h2 id="chess-computer" className={css.CardTitle}>
              <PieceIcon piece="n" color="black" size="28px" />
              {tr('chess.lobby.computer', 'Play the computer')}
            </h2>
            <div className={css.Field}>
              <span className={css.FieldLabel}>
                {tr('chess.lobby.level', 'Level {{level}}', { level })} · {levelName(level)}
              </span>
              <div
                className={css.LevelRow}
                role="radiogroup"
                aria-label={tr('chess.lobby.strength', 'Strength')}
              >
                {LEVELS.map((_, i) => (
                  <button
                    // eslint-disable-next-line react/no-array-index-key
                    key={i}
                    type="button"
                    role="radio"
                    aria-checked={level === i + 1}
                    className={css.LevelChip}
                    onClick={() => setLevel(i + 1)}
                  >
                    {i + 1}
                  </button>
                ))}
              </div>
            </div>
            <ColorPick id="chess-computer-color" value={cpuColor} onChange={setCpuColor} />
            <button type="button" className={css.BigPrimary} onClick={playComputer}>
              {tr('chess.lobby.computer_start', 'Play the computer')}
            </button>
            {saved && saved.moves.length > 0 && !outcomeOf(saved) && (
              <button
                type="button"
                className={css.Button}
                onClick={() => navigate(getGamesChessComputerPath())}
              >
                {tr(
                  'chess.lobby.computer_resume',
                  'Resume your game (level {{level}}, move {{move}})',
                  {
                    level: saved.level,
                    move: Math.floor(saved.moves.length / 2) + 1,
                  }
                )}
              </button>
            )}
            <p className={css.Muted}>
              {tr(
                'chess.lobby.computer_hint',
                'Stockfish runs on your device. No clock, takebacks allowed, and a review at the end.'
              )}
            </p>
          </section>
        </div>

        <section aria-labelledby="chess-open">
          <h2 id="chess-open" className={css.SectionTitle}>
            {tr('chess.lobby.open_games', 'Open games')}
          </h2>
          {!tables && <p className={css.Muted}>{tr('table_games.loading', 'Loading…')}</p>}
          {tables && !open.length && (
            <p className={css.Empty}>
              {tr(
                'chess.lobby.none',
                'Nobody is playing right now. Create a game and call a friend.'
              )}
            </p>
          )}
          {open.length > 0 && <ul className={css.TableList}>{[...waiting, ...live].map(row)}</ul>}
        </section>

        {recent.length > 0 && (
          <section aria-labelledby="chess-recent">
            <h2 id="chess-recent" className={css.SectionTitle}>
              {tr('chess.lobby.recent', 'Your recent games')}
            </h2>
            <ul className={css.TableList}>{recent.map(row)}</ul>
          </section>
        )}

        <details className={css.Rules}>
          <summary>{tr('table_games.rules', 'Table rules')}</summary>
          <p className={css.Muted}>{rulesText('chess')}</p>
        </details>
      </div>
    </main>
  );
}
