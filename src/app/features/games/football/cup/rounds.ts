import { tr } from '../../../translation/tr';
import { Cup, CupMatch, Slot } from './api';

// Names and states for the bracket on screen; the API decides everything else.

// Rounds are named from the final back: Final, Semifinal, Quarter-finals, Round of 16...
export const roundName = (r: number, rounds: number): string => {
  const fromEnd = rounds - 1 - r;
  if (fromEnd === 0) return tr('football.cup.final', 'Final');
  if (fromEnd === 1) return tr('football.cup.semis', 'Semi-finals');
  if (fromEnd === 2) return tr('football.cup.quarters', 'Quarter-finals');
  return tr('football.cup.round_of', 'Round of {{n}}', { n: 2 ** (fromEnd + 1) });
};

export type MatchState = 'bye' | 'waiting' | 'ready' | 'played';

export const matchState = (m: CupMatch): MatchState => {
  if (m.a === -1 || m.b === -1) return 'bye';
  if (m.a === null || m.b === null) return 'waiting';
  return m.score ? 'played' : 'ready';
};

// The match a result decides (the next round's, and the third-place one from a semi-final):
// while one of them has a result, this one can't change.
export const locked = (cup: Cup, id: string): boolean => {
  const { rounds, third } = cup.bracket;
  const m = /^(\d+)-(\d+)$/.exec(id);
  if (!m) return false;
  const r = Number(m[1]);
  const k = Number(m[2]);
  const next = rounds[r + 1]?.[Math.floor(k / 2)];
  if (next?.score) return true;
  return r === rounds.length - 2 && !!third?.score;
};

export const entryName = (cup: Cup, slot: Slot): string => {
  if (slot === -1) return tr('football.cup.bye', 'Bye');
  if (slot === null) return tr('football.cup.tbd', 'To be decided');
  return cup.entries[slot]?.name ?? '?';
};

export const cupErrorText = (code: string): string => {
  switch (code) {
    case 'bad_name':
      return tr('football.cup.err.name', 'Give the championship a name.');
    case 'bad_entries':
      return tr('football.cup.err.entries', 'A championship has 2 to 32 entries.');
    case 'bad_entry':
      return tr('football.cup.err.entry', 'Every entry needs a name.');
    case 'duplicate_entry':
      return tr('football.cup.err.duplicate', 'Two entries have the same name.');
    case 'needs_penalties':
      return tr('football.cup.err.penalties', 'A draw needs the penalty shoot-out, with a winner.');
    case 'later_played':
      return tr('football.cup.err.later', 'The next match already has a result: clear it first.');
    case 'not_organizer':
      return tr('football.cup.err.organizer', 'Only the organizer can change this championship.');
    case 'not_found':
      return tr('football.cup.err.not_found', 'This championship doesn’t exist anymore.');
    default:
      return tr('football.cup.err.other', 'That didn’t work. Try again.');
  }
};
