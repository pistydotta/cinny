import React, { useEffect, useMemo, useState } from 'react';
import { Segmented } from '../../forge-theme/Segmented';
import { useGameBack, useGameScreen } from '../../android-app/useGameScreen';
import { tr } from '../../translation/tr';
import { GameDialog } from '../ui/GameDialog';
import { GameTopBar } from '../ui/GameTopBar';
import { LobbyScope, StageScope } from '../ui/gameTheme.css';
import { gameButton } from '../ui/gameUi.css';
import { createMatch } from './engine/match';
import { Team, matchKits, teamById } from './engine/teams';
import { Difficulty } from './engine/types';
import { ACTIONS, KeyMap, KeySets, keyLabel, loadKeys, saveKeys } from './controls';
import { Graphics, loadGraphics, saveGraphics } from './options';
import { OptionsDialog, actionName, useKeyboardLayout } from './OptionsDialog';
import { unlockAudio } from '../horde/audio/context';
import { FinalScore, MatchHud } from './MatchHud';
import { TeamPicker } from './TeamPicker';
import { TouchControls, hasTouchControls } from './TouchControls';
import { localSource } from './source';
import { useMatchCanvas } from './useMatchCanvas';
import { OnlineLobby } from './OnlineLobby';
import { OnlineMatch } from './OnlineMatch';
import { SubsDialog } from './SubsDialog';
import { createFootballApi } from './online/api';
import { createCupApi } from './cup/api';
import { CupPanel } from './cup/CupPanel';
import { CupView } from './cup/CupView';
import * as css from './football.css';
import { Choices, HALF_OPTIONS, Mode, loadChoices, saveChoices } from './setup';

// The football game: a menu to pick the teams and the mode, then the match on a canvas with the
// scoreboard over it. The engine, the 3D scene and the sound load only when a match starts.

function KeyboardHelp({ mode, keys }: { mode: Mode; keys: KeySets }) {
  const layout = useKeyboardLayout();
  const sets: [string | undefined, KeyMap][] =
    mode === 'local'
      ? [
          [tr('football.player1', 'Player 1'), keys.p1],
          [tr('football.player2', 'Player 2'), keys.p2],
        ]
      : [[undefined, keys.alone]];
  const names = (codes: string[]) => codes.map((c) => keyLabel(c, layout)).join(' / ') || '—';
  return (
    <>
      {sets.map(([who, map]) => (
        <div key={who ?? 'alone'} className={css.Keys}>
          {who && (
            <>
              <span className={css.Key}>{who}</span>
              <span />
            </>
          )}
          <span className={css.Key}>
            {(['up', 'left', 'down', 'right'] as const)
              .map((a) => (map[a][0] ? keyLabel(map[a][0], layout) : '—'))
              .join(' ')}
          </span>
          <span>{tr('football.keys.move', 'Run')}</span>
          {ACTIONS.filter((a) => !['up', 'down', 'left', 'right'].includes(a)).map((a) => (
            <React.Fragment key={a}>
              <span className={css.Key}>{names(map[a])}</span>
              <span>{actionName(a)}</span>
            </React.Fragment>
          ))}
        </div>
      ))}
      <div className={css.Keys}>
        <span className={css.Key}>Esc / P</span>
        <span>{tr('football.keys.pause', 'Pause')}</span>
      </div>
      <p className={css.Note}>
        {tr(
          'football.keys.first_time',
          'Press pass or shoot while the ball is on its way to play it first time. Defending, hold the through-ball key to press the player on the ball and tap it to tackle.'
        )}
      </p>
      <p className={css.Note}>
        {tr(
          'football.keys.pad',
          'Gamepads work too: A pass, B shoot, Y through ball, X lob, RT sprint.'
        )}
      </p>
    </>
  );
}

function ControlsHelp({ mode, keys }: { mode: Mode; keys: KeySets }) {
  const keyboard = <KeyboardHelp mode={mode} keys={keys} />;
  return (
    <div className={css.Picker}>
      <span className={css.Label}>{tr('football.controls', 'Controls')}</span>
      {hasTouchControls() ? (
        <>
          <span className={css.Note}>
            {tr(
              'football.touch.help',
              'Drag the stick to move and aim. Hold Sprint to run faster. Hold Shoot or Lob for power, then release. In defense, Pass switches players, Shoot slides and Through tackles. Hold Through to press.'
            )}
          </span>
          {mode === 'local' && (
            <span className={css.Note}>
              {tr(
                'football.touch.local',
                'Player 1 uses the screen. Player 2 needs a keyboard or a second gamepad.'
              )}
            </span>
          )}
          <details>
            <summary className={css.KeyboardSummary}>
              {tr('football.touch.keyboard', 'Keyboard and gamepad')}
            </summary>
            {keyboard}
          </details>
        </>
      ) : (
        keyboard
      )}
    </div>
  );
}

type MatchProps = {
  choices: Choices;
  seed: number;
  inCall: boolean;
  keys: KeySets;
  graphics: Graphics;
  optionsOpen: boolean;
  onOptions: () => void;
  onExit: () => void;
  onRematch: () => void;
};

function MatchScreen({
  choices,
  seed,
  inCall,
  keys,
  graphics,
  optionsOpen,
  onOptions,
  onExit,
  onRematch,
}: MatchProps) {
  const home = teamById(choices.home);
  const away = teamById(choices.away);
  const teams: [Team, Team] = [home, away];
  const kits = useMemo(() => matchKits(home, away), [home, away]);
  const local = choices.mode === 'local';
  const source = useMemo(
    () =>
      localSource(
        createMatch({
          seed,
          teams: [home.id, away.id],
          slots: local ? [0, 1] : [0],
          halfMinutes: choices.halfMinutes,
          difficulty: choices.difficulty,
          shootout: choices.shootout,
        })
      ),
    // A new seed is a new match; the rest is fixed while it plays.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [seed]
  );
  const { canvasRef, runnerRef, hud, loading, failed, ended } = useMatchCanvas({
    source,
    kits,
    devices: local ? ['p1', 'p2'] : ['p1'],
    mine: local ? [0, 1] : [0],
    labels: local
      ? [tr('football.player1', 'Player 1'), tr('football.player2', 'Player 2')]
      : undefined,
    keys,
    graphics,
    inCall,
  });

  const [subsOpen, setSubsOpen] = useState(false);
  // The substitutions screen belongs to the pause: playing on closes it.
  useEffect(() => {
    if (!hud?.paused) setSubsOpen(false);
  }, [hud?.paused]);
  const paused = !!hud?.paused && !ended && !optionsOpen && !subsOpen;
  const touch = hasTouchControls();
  // Leaving by the back arrow asks first, through the pause dialog, while a match is on.
  const back = () => {
    if (runnerRef.current && !ended) runnerRef.current.setPaused(true);
    else onExit();
  };
  useGameScreen(
    ended || hud?.paused ? ['immersive', 'landscape'] : ['immersive', 'landscape', 'awake']
  );
  // The app's back gesture does the same, and never leaves by itself.
  useGameBack(!!hud && !ended, () => (subsOpen ? setSubsOpen(false) : back()));

  return (
    <div className={`${css.Page} ${StageScope}`}>
      <GameTopBar
        title={`${home.name} × ${away.name}`}
        subtitle={
          local
            ? tr('football.mode.local', '2 players')
            : tr('football.mode.cpu_short', 'Against the CPU')
        }
        onBack={back}
      >
        <button
          type="button"
          className={gameButton({ size: 'sm', variant: 'secondary' })}
          onClick={() => runnerRef.current?.setPaused(!hud?.paused)}
          disabled={loading || !!ended}
        >
          {hud?.paused ? tr('football.resume', 'Resume') : tr('football.pause', 'Pause')}
        </button>
      </GameTopBar>
      <div className={touch ? css.TouchStage : css.Stage}>
        <canvas ref={canvasRef} className={css.Canvas} />
        <MatchHud hud={hud} loading={loading} failed={failed} teams={teams} kits={kits} />
        {touch && runnerRef.current && hud && !hud.paused && !hud.var && !ended && !optionsOpen && (
          <TouchControls pad={runnerRef.current.touch} />
        )}
      </div>

      {paused && (
        <GameDialog
          title={tr('football.paused', 'Paused')}
          onClose={() => runnerRef.current?.setPaused(false)}
          size="sm"
        >
          <div className={css.DialogBody}>
            <button
              type="button"
              className={gameButton({ variant: 'primary' })}
              onClick={() => runnerRef.current?.setPaused(false)}
            >
              {tr('football.resume', 'Resume')}
            </button>
            <button
              type="button"
              className={gameButton({ variant: 'secondary' })}
              onClick={() => setSubsOpen(true)}
            >
              {tr('football.subs.title', 'Substitutions')}
            </button>
            <button
              type="button"
              className={gameButton({ variant: 'secondary' })}
              onClick={onOptions}
            >
              {tr('football.options_title', 'Options')}
            </button>
            <button type="button" className={gameButton({ variant: 'secondary' })} onClick={onExit}>
              {tr('football.quit', 'Leave the match')}
            </button>
          </div>
        </GameDialog>
      )}

      {subsOpen && !ended && runnerRef.current && (
        <SubsDialog runner={runnerRef.current} teams={teams} onClose={() => setSubsOpen(false)} />
      )}

      {ended && (
        <GameDialog title={tr('football.full_time', 'Full time')} onClose={onExit} size="sm">
          <div className={css.DialogBody}>
            <FinalScore match={ended} teams={teams} />
            <button
              type="button"
              className={gameButton({ variant: 'primary' })}
              onClick={onRematch}
            >
              {tr('football.rematch', 'Rematch')}
            </button>
            <button type="button" className={gameButton({ variant: 'secondary' })} onClick={onExit}>
              {tr('football.back_menu', 'Back to the menu')}
            </button>
          </div>
        </GameDialog>
      )}
    </div>
  );
}

export function FootballGame({
  onBack,
  inCall,
  userId,
  getToken,
  nameOf,
  matchId,
  matchRole,
  onOpenMatch,
  onCloseMatch,
  cupId,
  onOpenCup,
  onCloseCup,
}: {
  onBack: () => void;
  inCall: boolean;
  userId: string;
  getToken: () => string | null;
  nameOf: (userId: string) => string;
  // An online match's link: /games/football/match/<id>/, with ?as=play|watch from the lobby.
  matchId?: string;
  matchRole?: 'play' | 'watch';
  onOpenMatch: (id: string, role: 'play' | 'watch') => void;
  onCloseMatch: () => void;
  // A championship's page: /games/football/cup/<id>/.
  cupId?: string;
  onOpenCup: (id: string) => void;
  onCloseCup: () => void;
}) {
  const api = useMemo(() => createFootballApi(getToken), [getToken]);
  const cupApi = useMemo(() => createCupApi(getToken), [getToken]);
  const [choices, setChoices] = useState<Choices>(loadChoices);
  const [seed, setSeed] = useState<number>();
  const set = (patch: Partial<Choices>) =>
    setChoices((c) => {
      const next = { ...c, ...patch };
      saveChoices(next);
      return next;
    });
  const [keys, setKeys] = useState<KeySets>(loadKeys);
  const [graphics, setGraphics] = useState<Graphics>(loadGraphics);
  const [optionsOpen, setOptionsOpen] = useState(false);
  // Over a match, back closes the options and not the match under them.
  useGameBack(optionsOpen && (seed !== undefined || !!matchId), () => setOptionsOpen(false));
  const changeKeys = (k: KeySets) => {
    setKeys(k);
    saveKeys(k);
  };
  const changeGraphics = (g: Graphics) => {
    setGraphics(g);
    saveGraphics(g);
  };
  const start = () => {
    // On the click: browsers only let a page make sound after the person did something.
    unlockAudio();
    setSeed(Math.floor(Math.random() * 2 ** 31));
  };

  const options = optionsOpen && (
    <OptionsDialog
      keys={keys}
      graphics={graphics}
      onKeys={changeKeys}
      onGraphics={changeGraphics}
      onClose={() => setOptionsOpen(false)}
      twoPlayers={choices.mode === 'local'}
    />
  );

  if (matchId)
    return (
      <>
        <OnlineMatch
          key={matchId}
          matchId={matchId}
          wanted={matchRole}
          userId={userId}
          getToken={getToken}
          nameOf={nameOf}
          api={api}
          keys={keys}
          graphics={graphics}
          inCall={inCall}
          optionsOpen={optionsOpen}
          onOptions={() => setOptionsOpen(true)}
          onLeave={onCloseMatch}
        />
        {options}
      </>
    );

  if (cupId)
    return (
      <CupView
        key={cupId}
        cupId={cupId}
        api={cupApi}
        userId={userId}
        nameOf={nameOf}
        onBack={onCloseCup}
        onPlay={(home, away) => {
          unlockAudio();
          api
            .create({
              home: home ?? choices.home,
              away: away ?? choices.away,
              halfMinutes: choices.halfMinutes,
              perSide: 1,
              // A cup match needs a winner.
              shootout: true,
            })
            .then((room) => onOpenMatch(room.id, 'play'))
            .catch(() => undefined);
        }}
      />
    );

  if (seed !== undefined)
    return (
      <>
        <MatchScreen
          key={seed}
          choices={choices}
          seed={seed}
          inCall={inCall}
          keys={keys}
          graphics={graphics}
          optionsOpen={optionsOpen}
          onOptions={() => setOptionsOpen(true)}
          onExit={() => setSeed(undefined)}
          onRematch={start}
        />
        {options}
      </>
    );

  return (
    <div className={`${css.Page} ${LobbyScope}`}>
      <GameTopBar
        title={tr('football.title', 'FIFUMA')}
        subtitle={tr('football.subtitle', 'Brasileirão and national teams')}
        onBack={onBack}
      />
      <div className={css.Menu}>
        <div className={css.Row}>
          <Segmented<Mode>
            label={tr('football.mode_label', 'Mode')}
            value={choices.mode}
            onChange={(mode) => set({ mode })}
            options={[
              { value: 'cpu', name: tr('football.mode.cpu', 'Against the CPU') },
              { value: 'local', name: tr('football.mode.local', '2 players') },
              { value: 'online', name: tr('football.mode.online', 'Online') },
              { value: 'cup', name: tr('football.mode.cup', 'Championship') },
            ]}
          />
        </div>

        {choices.mode === 'cup' && <CupPanel api={cupApi} nameOf={nameOf} onOpen={onOpenCup} />}

        {choices.mode !== 'cup' && (
          <div className={css.Pickers}>
            <TeamPicker
              title={
                {
                  local: tr('football.player1', 'Player 1'),
                  cpu: tr('football.your_team', 'Your team'),
                  online: tr('football.home_team', 'Home team'),
                  cup: '',
                }[choices.mode]
              }
              value={choices.home}
              onChange={(home) => set({ home })}
            />
            <TeamPicker
              title={
                {
                  local: tr('football.player2', 'Player 2'),
                  cpu: tr('football.opponent', 'Opponent'),
                  online: tr('football.away_team', 'Away team'),
                  cup: '',
                }[choices.mode]
              }
              value={choices.away}
              onChange={(away) => set({ away })}
            />
          </div>
        )}

        <div className={css.Row}>
          {choices.mode === 'cpu' && (
            <>
              <span className={css.Label}>{tr('football.difficulty', 'Difficulty')}</span>
              <Segmented<Difficulty>
                label={tr('football.difficulty', 'Difficulty')}
                value={choices.difficulty}
                onChange={(difficulty) => set({ difficulty })}
                options={[
                  { value: 'easy', name: tr('football.easy', 'Easy') },
                  { value: 'normal', name: tr('football.normal', 'Normal') },
                  { value: 'hard', name: tr('football.hard', 'Hard') },
                ]}
              />
            </>
          )}
          {choices.mode === 'online' && (
            <>
              <span className={css.Label}>{tr('football.per_side', 'People a side')}</span>
              <Segmented<string>
                label={tr('football.per_side', 'People a side')}
                value={String(choices.perSide)}
                onChange={(v) => set({ perSide: Number(v) })}
                options={['1', '2', '3', '4'].map((n) => ({ value: n, name: n }))}
              />
            </>
          )}
          <span className={css.Label}>{tr('football.half_length', 'Each half')}</span>
          <Segmented<string>
            label={tr('football.half_length', 'Each half')}
            value={String(choices.halfMinutes)}
            onChange={(v) => set({ halfMinutes: Number(v) })}
            options={HALF_OPTIONS.map((n) => ({
              value: String(n),
              name: tr('football.minutes', '{{n}} min', { n }),
            }))}
          />
          <span className={css.Label}>{tr('football.draw_label', 'A draw')}</span>
          <Segmented<string>
            label={tr('football.draw_label', 'A draw')}
            value={choices.shootout ? 'pens' : 'draw'}
            onChange={(v) => set({ shootout: v === 'pens' })}
            options={[
              { value: 'draw', name: tr('football.draw_stands', 'Stands') },
              { value: 'pens', name: tr('football.draw_pens', 'Penalties') },
            ]}
          />
        </div>

        {choices.mode === 'online' && (
          <OnlineLobby
            api={api}
            userId={userId}
            home={choices.home}
            away={choices.away}
            perSide={choices.perSide}
            halfMinutes={choices.halfMinutes}
            shootout={choices.shootout}
            nameOf={nameOf}
            onOpen={(id, role) => {
              unlockAudio();
              onOpenMatch(id, role);
            }}
          />
        )}

        <div className={css.Row}>
          {choices.mode !== 'online' && choices.mode !== 'cup' && (
            <button
              type="button"
              className={gameButton({ variant: 'primary', size: 'lg' })}
              onClick={start}
            >
              {tr('football.play', 'Play')}
            </button>
          )}
          <button
            type="button"
            className={gameButton({ variant: 'secondary', size: 'lg' })}
            onClick={() => setOptionsOpen(true)}
          >
            {tr('football.options_title', 'Options')}
          </button>
        </div>

        <ControlsHelp mode={choices.mode} keys={keys} />
      </div>
      {options}
    </div>
  );
}
