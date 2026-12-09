import React, { useCallback, useEffect, useState } from 'react';
import { tr } from '../../../translation/tr';
import { ApiError } from '../../../../utils/blazeroomApi';
import { GameDialog } from '../../ui/GameDialog';
import { GameTopBar } from '../../ui/GameTopBar';
import { LobbyScope } from '../../ui/gameTheme.css';
import { gameButton } from '../../ui/gameUi.css';
import { teamById } from '../engine/teams';
import { Shirt } from '../MatchHud';
import * as fcss from '../football.css';
import { Cup, CupApi, CupEntry, CupMatch, Slot } from './api';
import { cupErrorText, entryName, locked, matchState, roundName } from './rounds';
import { TeamSelect } from './TeamSelect';
import * as css from './cup.css';

// A championship's page: the bracket, the podium once the final is played, and, for the
// organizer, the results and the entries' names and teams. Anyone can start a bracket match
// online with the two entries' teams. The page reloads the cup every few seconds, so people
// following the link see results as they are typed.

const REFRESH_MS = 8000;

function TeamShirt({ team }: { team: string | null | undefined }) {
  return team ? <Shirt team={teamById(team)} /> : <span className={css.NoShirt} aria-hidden />;
}

function MatchCard({ cup, match, onOpen }: { cup: Cup; match: CupMatch; onOpen?: () => void }) {
  const state = matchState(match);
  const side = (slot: Slot, i: 0 | 1) => {
    const entry = slot !== null && slot >= 0 ? cup.entries[slot] : undefined;
    return (
      <div
        className={css.Side}
        data-won={match.winner !== null && match.winner === slot && state === 'played'}
        data-lost={match.loser !== null && match.loser === slot}
      >
        <TeamShirt team={entry?.team} />
        <span className={css.SideName}>{entryName(cup, slot)}</span>
        {match.pens && <span className={css.Pens}>({match.pens[i]})</span>}
        {match.score && <span className={css.Goals}>{match.score[i]}</span>}
      </div>
    );
  };
  const body = (
    <>
      {side(match.a, 0)}
      {side(match.b, 1)}
    </>
  );
  if (!onOpen || state === 'bye' || state === 'waiting')
    return (
      <div className={css.Match} data-state={state}>
        {body}
      </div>
    );
  return (
    <button type="button" className={css.Match} data-state={state} onClick={onOpen}>
      {body}
    </button>
  );
}

const goalsOf = (text: string): number | undefined => {
  if (!/^\d{1,2}$/.test(text.trim())) return undefined;
  return Number(text);
};

function ResultDialog({
  cup,
  match,
  organizer,
  api,
  onCup,
  onPlay,
  onClose,
}: {
  cup: Cup;
  match: CupMatch;
  organizer: boolean;
  api: CupApi;
  onCup: (cup: Cup) => void;
  onPlay: (home: string | null, away: string | null) => void;
  onClose: () => void;
}) {
  const a = cup.entries[match.a as number];
  const b = cup.entries[match.b as number];
  const [score, setScore] = useState(match.score?.map(String) ?? ['', '']);
  const [pens, setPens] = useState(match.pens?.map(String) ?? ['', '']);
  const [error, setError] = useState<string>();
  const [busy, setBusy] = useState(false);
  const isLocked = locked(cup, match.id);
  const ga = goalsOf(score[0]);
  const gb = goalsOf(score[1]);
  const draw = ga !== undefined && ga === gb;

  const run = (job: Promise<Cup>) => {
    setBusy(true);
    setError(undefined);
    job
      .then((next) => {
        onCup(next);
        onClose();
      })
      .catch((e) => setError(cupErrorText(e instanceof ApiError ? e.code : 'other')))
      .finally(() => setBusy(false));
  };

  const save = () => {
    if (ga === undefined || gb === undefined) {
      setError(tr('football.cup.err.score', 'Type both scores.'));
      return;
    }
    const pa = goalsOf(pens[0]);
    const pb = goalsOf(pens[1]);
    if (draw && (pa === undefined || pb === undefined || pa === pb)) {
      setError(cupErrorText('needs_penalties'));
      return;
    }
    run(api.setResult(cup.id, match.id, [ga, gb], draw ? [pa as number, pb as number] : undefined));
  };

  const input = (values: string[], set: (v: string[]) => void, i: number, label: string) => (
    <input
      className={css.ScoreInput}
      inputMode="numeric"
      aria-label={label}
      maxLength={2}
      value={values[i]}
      disabled={!organizer || isLocked}
      onChange={(evt) => set(values.map((v, k) => (k === i ? evt.target.value : v)))}
    />
  );

  return (
    <GameDialog title={tr('football.cup.match', 'Match')} onClose={onClose} size="sm">
      <div className={fcss.DialogBody}>
        <div className={css.ResultRow}>
          <span className={css.ResultNameEnd}>{a.name}</span>
          <TeamShirt team={a.team} />
          <span>×</span>
          <TeamShirt team={b.team} />
          <span className={css.ResultName}>{b.name}</span>
        </div>
        {(organizer || match.score) && (
          <div className={css.ResultRow}>
            <span />
            {input(
              score,
              setScore,
              0,
              tr('football.cup.goals_of', 'Goals of {{name}}', { name: a.name })
            )}
            <span>×</span>
            {input(
              score,
              setScore,
              1,
              tr('football.cup.goals_of', 'Goals of {{name}}', { name: b.name })
            )}
            <span />
          </div>
        )}
        {(draw || match.pens) && (
          <>
            <span className={fcss.Label}>{tr('football.cup.penalties', 'Penalties')}</span>
            <div className={css.ResultRow}>
              <span />
              {input(
                pens,
                setPens,
                0,
                tr('football.cup.pens_of', 'Penalties of {{name}}', { name: a.name })
              )}
              <span>×</span>
              {input(
                pens,
                setPens,
                1,
                tr('football.cup.pens_of', 'Penalties of {{name}}', { name: b.name })
              )}
              <span />
            </div>
          </>
        )}
        {organizer && isLocked && <p className={fcss.Note}>{cupErrorText('later_played')}</p>}
        {error && <p className={css.ErrorText}>{error}</p>}
        <div className={fcss.Row}>
          {organizer && !isLocked && (
            <button
              type="button"
              className={gameButton({ variant: 'primary' })}
              disabled={busy}
              onClick={save}
            >
              {tr('football.cup.save', 'Save result')}
            </button>
          )}
          {organizer && !isLocked && match.score && (
            <button
              type="button"
              className={gameButton({ variant: 'secondary' })}
              disabled={busy}
              onClick={() => run(api.clearResult(cup.id, match.id))}
            >
              {tr('football.cup.clear', 'Clear result')}
            </button>
          )}
          {!match.score && (
            <button
              type="button"
              className={gameButton({ variant: organizer ? 'secondary' : 'primary' })}
              onClick={() => onPlay(a.team, b.team)}
            >
              {tr('football.cup.play_online', 'Play it online')}
            </button>
          )}
        </div>
        {!match.score && (
          <p className={fcss.Note}>
            {tr(
              'football.cup.play_help',
              'Creates an online match with both teams; send its link to the two of them. The organizer types the result here afterwards.'
            )}
          </p>
        )}
      </div>
    </GameDialog>
  );
}

function EntryEditor({
  cup,
  index,
  api,
  onCup,
}: {
  cup: Cup;
  index: number;
  api: CupApi;
  onCup: (cup: Cup) => void;
}) {
  const saved = cup.entries[index];
  const [entry, setEntry] = useState<CupEntry>(saved);
  const [error, setError] = useState<string>();
  // The page reloads the cup now and then: only a saved change replaces what is typed here.
  useEffect(() => setEntry({ name: saved.name, team: saved.team }), [saved.name, saved.team]);
  const changed = entry.name !== saved.name || entry.team !== saved.team;
  const save = () =>
    api
      .setEntry(cup.id, index, entry)
      .then((next) => {
        setError(undefined);
        onCup(next);
      })
      .catch((e) => setError(cupErrorText(e instanceof ApiError ? e.code : 'other')));
  return (
    <>
      <div className={css.EntryRow}>
        <span className={css.Seed}>{index + 1}</span>
        <input
          className={css.TextInput}
          aria-label={tr('football.cup.entry_n', 'Entry {{n}}', { n: index + 1 })}
          maxLength={32}
          value={entry.name}
          onChange={(evt) => setEntry({ ...entry, name: evt.target.value })}
        />
        <TeamSelect
          label={tr('football.cup.team_of', 'Team of entry {{n}}', { n: index + 1 })}
          value={entry.team}
          onChange={(team) => setEntry({ ...entry, team })}
        />
        <button
          type="button"
          className={gameButton({ size: 'sm', variant: 'primary' })}
          disabled={!changed}
          onClick={save}
        >
          {tr('football.cup.save_entry', 'Save')}
        </button>
      </div>
      {error && <p className={css.ErrorText}>{error}</p>}
    </>
  );
}

function Podium({ cup }: { cup: Cup }) {
  const { champion, runnerUp, thirdPlace } = cup.bracket;
  if (champion === null || champion < 0) return null;
  const place = (slot: Slot, label: string, big: boolean) => {
    if (slot === null || slot < 0) return null;
    const e = cup.entries[slot];
    return (
      <span className={big ? css.PodiumPlace : css.PodiumSmall}>
        {label} <TeamShirt team={e.team} /> {e.name}
      </span>
    );
  };
  return (
    <div className={css.Podium}>
      {place(champion, '🏆', true)}
      {place(runnerUp, '🥈', false)}
      {place(thirdPlace, '🥉', false)}
    </div>
  );
}

export function CupView({
  cupId,
  api,
  userId,
  nameOf,
  onBack,
  onPlay,
}: {
  cupId: string;
  api: CupApi;
  userId: string;
  nameOf: (userId: string) => string;
  onBack: () => void;
  onPlay: (home: string | null, away: string | null) => void;
}) {
  const [cup, setCup] = useState<Cup>();
  const [error, setError] = useState<string>();
  const [open, setOpen] = useState<string>();
  const [editing, setEditing] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [copied, setCopied] = useState(false);

  const load = useCallback(
    () =>
      api
        .get(cupId)
        .then((c) => {
          setCup(c);
          setError(undefined);
        })
        .catch((e) => setError(cupErrorText(e instanceof ApiError ? e.code : 'other'))),
    [api, cupId]
  );
  useEffect(() => {
    load();
    const timer = setInterval(load, REFRESH_MS);
    return () => clearInterval(timer);
  }, [load]);

  const organizer = !!cup && cup.owner === userId;
  const all = cup
    ? [...cup.bracket.rounds.flat(), ...(cup.bracket.third ? [cup.bracket.third] : [])]
    : [];
  const openMatch = all.find((m) => m.id === open);

  const copyLink = () => {
    navigator.clipboard
      ?.writeText(window.location.href)
      .then(() => {
        setCopied(true);
        setTimeout(() => setCopied(false), 1500);
      })
      .catch(() => undefined);
  };

  return (
    <div className={`${fcss.Page} ${LobbyScope}`}>
      <GameTopBar
        title={cup?.name ?? tr('football.cup.title', 'Championships')}
        subtitle={
          cup &&
          tr('football.cup.by', 'Organized by {{name}} · {{n}} entries', {
            name: nameOf(cup.owner),
            n: cup.entries.length,
          })
        }
        onBack={onBack}
      >
        <button
          type="button"
          className={gameButton({ size: 'sm', variant: 'secondary' })}
          onClick={copyLink}
        >
          {copied ? tr('football.cup.copied', 'Copied!') : tr('football.cup.copy', 'Copy link')}
        </button>
      </GameTopBar>
      <div className={fcss.Menu}>
        {error && <p className={css.ErrorText}>{error}</p>}
        {!cup && !error && <p className={fcss.Note}>{tr('football.cup.loading', 'Loading…')}</p>}
        {cup && (
          <>
            <Podium cup={cup} />
            {organizer && !cup.bracket.rounds.flat().some((m) => m.score) && (
              <p className={fcss.Note}>
                {tr(
                  'football.cup.organizer_help',
                  'Click a match to type its result; the winner goes on to the next round.'
                )}
              </p>
            )}
            <div className={css.Bracket}>
              {cup.bracket.rounds.map((round, r) => (
                // eslint-disable-next-line react/no-array-index-key
                <div key={r} className={css.Round}>
                  <span className={css.RoundTitle}>{roundName(r, cup.bracket.rounds.length)}</span>
                  {round.map((m) => (
                    <MatchCard key={m.id} cup={cup} match={m} onOpen={() => setOpen(m.id)} />
                  ))}
                </div>
              ))}
            </div>
            {cup.bracket.third && (
              <div className={css.Round}>
                <span className={css.RoundTitle}>{tr('football.cup.third', 'Third place')}</span>
                <MatchCard cup={cup} match={cup.bracket.third} onOpen={() => setOpen('third')} />
              </div>
            )}
            {organizer && (
              <div className={fcss.Picker}>
                <div className={fcss.Row}>
                  <span className={fcss.Label}>{tr('football.cup.entries', 'Entries')}</span>
                  <button
                    type="button"
                    className={gameButton({ size: 'sm', variant: 'secondary' })}
                    onClick={() => setEditing((e) => !e)}
                  >
                    {editing
                      ? tr('football.cup.done_editing', 'Done')
                      : tr('football.cup.edit_entries', 'Edit names and teams')}
                  </button>
                  <button
                    type="button"
                    className={gameButton({ size: 'sm', variant: 'secondary' })}
                    onClick={() => setConfirmDelete(true)}
                  >
                    {tr('football.cup.delete', 'Delete championship')}
                  </button>
                </div>
                {editing &&
                  cup.entries.map((e, i) => (
                    <EntryEditor
                      // Entries never move: the index is the entry.
                      // eslint-disable-next-line react/no-array-index-key
                      key={`${i}:${e.name}`}
                      cup={cup}
                      index={i}
                      api={api}
                      onCup={setCup}
                    />
                  ))}
              </div>
            )}
          </>
        )}
      </div>
      {cup && openMatch && (
        <ResultDialog
          key={openMatch.id}
          cup={cup}
          match={openMatch}
          organizer={organizer}
          api={api}
          onCup={setCup}
          onPlay={onPlay}
          onClose={() => setOpen(undefined)}
        />
      )}
      {cup && confirmDelete && (
        <GameDialog
          title={tr('football.cup.delete', 'Delete championship')}
          onClose={() => setConfirmDelete(false)}
          size="sm"
        >
          <div className={fcss.DialogBody}>
            <p>
              {tr('football.cup.delete_sure', 'Delete “{{name}}” and all its results?', {
                name: cup.name,
              })}
            </p>
            <div className={fcss.Row}>
              <button
                type="button"
                className={gameButton({ variant: 'primary' })}
                onClick={() =>
                  api
                    .remove(cup.id)
                    .then(onBack)
                    .catch(() => undefined)
                }
              >
                {tr('football.cup.delete', 'Delete championship')}
              </button>
              <button
                type="button"
                className={gameButton({ variant: 'secondary' })}
                onClick={() => setConfirmDelete(false)}
              >
                {tr('football.cup.cancel', 'Cancel')}
              </button>
            </div>
          </div>
        </GameDialog>
      )}
    </div>
  );
}
