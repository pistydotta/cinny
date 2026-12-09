import React from 'react';
import { tr } from '../../../translation/tr';
import { TEAMS } from '../engine/teams';
import * as css from './cup.css';

// An entry's club or national team, or none yet.
export function TeamSelect({
  value,
  onChange,
  label,
}: {
  value: string | null;
  onChange: (team: string | null) => void;
  label: string;
}) {
  const group = (league: 'br' | 'nation') =>
    TEAMS.filter((t) => t.league === league).map((t) => (
      <option key={t.id} value={t.id}>
        {t.name}
      </option>
    ));
  return (
    <select
      className={css.Select}
      aria-label={label}
      value={value ?? ''}
      onChange={(evt) => onChange(evt.target.value || null)}
    >
      <option value="">{tr('football.cup.no_team', 'No team yet')}</option>
      <optgroup label={tr('football.league.br', 'Brasileirão')}>{group('br')}</optgroup>
      <optgroup label={tr('football.league.nation', 'National teams')}>{group('nation')}</optgroup>
    </select>
  );
}
