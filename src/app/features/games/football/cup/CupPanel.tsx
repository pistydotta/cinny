import React, { useEffect, useState } from 'react';
import { tr } from '../../../translation/tr';
import { ApiError } from '../../../../utils/blazeroomApi';
import { gameButton } from '../../ui/gameUi.css';
import { teamById } from '../engine/teams';
import { Shirt } from '../MatchHud';
import * as fcss from '../football.css';
import { CupApi, CupEntry, CupSummary } from './api';
import { cupErrorText } from './rounds';
import { TeamSelect } from './TeamSelect';
import * as css from './cup.css';

// The menu's Championship mode: the championships people have made, and a form to make one.
// Each one opens on its own page (/games/football/cup/<id>/), the link the organizer shares.

const MAX = 32;

function NewCup({
  api,
  onCreated,
  onCancel,
}: {
  api: CupApi;
  onCreated: (id: string) => void;
  onCancel: () => void;
}) {
  const [name, setName] = useState('');
  const [entries, setEntries] = useState<CupEntry[]>([
    { name: '', team: null },
    { name: '', team: null },
    { name: '', team: null },
    { name: '', team: null },
  ]);
  const [shuffle, setShuffle] = useState(true);
  const [thirdPlace, setThirdPlace] = useState(false);
  const [error, setError] = useState<string>();
  const [busy, setBusy] = useState(false);

  const setEntry = (i: number, patch: Partial<CupEntry>) =>
    setEntries((list) => list.map((e, k) => (k === i ? { ...e, ...patch } : e)));

  const create = () => {
    const filled = entries.filter((e) => e.name.trim());
    setBusy(true);
    setError(undefined);
    api
      .create({ name, entries: filled, shuffle, thirdPlace })
      .then((cup) => onCreated(cup.id))
      .catch((e) => setError(cupErrorText(e instanceof ApiError ? e.code : 'other')))
      .finally(() => setBusy(false));
  };

  return (
    <div className={fcss.Picker}>
      <span className={fcss.Label}>{tr('football.cup.new', 'New championship')}</span>
      <input
        className={css.TextInput}
        placeholder={tr('football.cup.name_hint', 'Championship name')}
        aria-label={tr('football.cup.name_hint', 'Championship name')}
        maxLength={60}
        value={name}
        onChange={(evt) => setName(evt.target.value)}
      />
      <span className={fcss.Note}>
        {tr(
          'football.cup.entries_help',
          'Entries: a person or a pair, with the team they play with. 2 to 32; with a number that isn’t 4, 8, 16 or 32, the top of the list gets a bye.'
        )}
      </span>
      {entries.map((e, i) => (
        // The list only grows or shrinks at the end, so the index is a stable key.
        // eslint-disable-next-line react/no-array-index-key
        <div key={i} className={css.EntryRow}>
          <span className={css.Seed}>{i + 1}</span>
          <input
            className={css.TextInput}
            placeholder={tr('football.cup.entry_hint', 'Name')}
            aria-label={tr('football.cup.entry_n', 'Entry {{n}}', { n: i + 1 })}
            maxLength={32}
            value={e.name}
            onChange={(evt) => setEntry(i, { name: evt.target.value })}
          />
          <TeamSelect
            label={tr('football.cup.team_of', 'Team of entry {{n}}', { n: i + 1 })}
            value={e.team}
            onChange={(team) => setEntry(i, { team })}
          />
          <button
            type="button"
            className={gameButton({ size: 'sm', variant: 'secondary' })}
            disabled={entries.length <= 2}
            onClick={() => setEntries((list) => list.filter((_, k) => k !== i))}
          >
            {tr('football.cup.remove', 'Remove')}
          </button>
        </div>
      ))}
      <div className={fcss.Row}>
        <button
          type="button"
          className={gameButton({ size: 'sm', variant: 'secondary' })}
          disabled={entries.length >= MAX}
          onClick={() => setEntries((list) => [...list, { name: '', team: null }])}
        >
          {tr('football.cup.add', 'Add entry')}
        </button>
        <label className={css.Check} htmlFor="cup-shuffle">
          <input
            id="cup-shuffle"
            type="checkbox"
            className={css.CheckInput}
            checked={shuffle}
            onChange={(evt) => setShuffle(evt.target.checked)}
          />
          {tr('football.cup.shuffle', 'Random draw (otherwise the list is the seeding)')}
        </label>
        <label className={css.Check} htmlFor="cup-third">
          <input
            id="cup-third"
            type="checkbox"
            className={css.CheckInput}
            checked={thirdPlace}
            onChange={(evt) => setThirdPlace(evt.target.checked)}
          />
          {tr('football.cup.third_place', 'Third-place match')}
        </label>
      </div>
      {error && <p className={css.ErrorText}>{error}</p>}
      <div className={fcss.Row}>
        <button
          type="button"
          className={gameButton({ variant: 'primary', size: 'lg' })}
          disabled={busy}
          onClick={create}
        >
          {tr('football.cup.draw', 'Make the draw')}
        </button>
        <button
          type="button"
          className={gameButton({ variant: 'secondary', size: 'lg' })}
          onClick={onCancel}
        >
          {tr('football.cup.cancel', 'Cancel')}
        </button>
      </div>
    </div>
  );
}

export function CupPanel({
  api,
  nameOf,
  onOpen,
}: {
  api: CupApi;
  nameOf: (userId: string) => string;
  onOpen: (id: string) => void;
}) {
  const [cups, setCups] = useState<CupSummary[]>();
  const [failed, setFailed] = useState(false);
  const [making, setMaking] = useState(false);

  useEffect(() => {
    let stop = false;
    api
      .list()
      .then((list) => !stop && setCups(list))
      .catch(() => !stop && setFailed(true));
    return () => {
      stop = true;
    };
  }, [api]);

  if (making) return <NewCup api={api} onCreated={onOpen} onCancel={() => setMaking(false)} />;

  return (
    <div className={fcss.Picker}>
      <span className={fcss.Label}>{tr('football.cup.title', 'Championships')}</span>
      <div className={fcss.Row}>
        <button
          type="button"
          className={gameButton({ variant: 'primary', size: 'lg' })}
          onClick={() => setMaking(true)}
        >
          {tr('football.cup.new', 'New championship')}
        </button>
        <span className={fcss.Note}>
          {tr(
            'football.cup.help',
            'A knockout bracket for your group: you draw it, type the results and everyone follows it on the link.'
          )}
        </span>
      </div>
      {failed && (
        <p className={fcss.Note}>{tr('football.online.offline', 'The server didn’t answer.')}</p>
      )}
      <div className={fcss.MatchList}>
        {cups && cups.length === 0 && (
          <p className={fcss.Note}>{tr('football.cup.none', 'No championships yet.')}</p>
        )}
        {cups?.map((c) => (
          <div key={c.id} className={fcss.MatchRow}>
            {c.champion?.team ? <Shirt team={teamById(c.champion.team)} /> : null}
            <span className={fcss.MatchRowText}>
              {c.champion
                ? tr(
                    'football.cup.row_done',
                    '{{name}} · {{n}} entries · champion: {{champion}} · by {{owner}}',
                    { name: c.name, n: c.size, champion: c.champion.name, owner: nameOf(c.owner) }
                  )
                : tr(
                    'football.cup.row',
                    '{{name}} · {{n}} entries · {{played}} of {{total}} matches · by {{owner}}',
                    {
                      name: c.name,
                      n: c.size,
                      played: c.played,
                      total: c.total,
                      owner: nameOf(c.owner),
                    }
                  )}
            </span>
            <button
              type="button"
              className={gameButton({ size: 'sm', variant: 'secondary' })}
              onClick={() => onOpen(c.id)}
            >
              {tr('football.cup.open', 'Open')}
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}
