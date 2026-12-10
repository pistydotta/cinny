import { describe, expect, it } from 'vitest';
import { tournamentRowDetail, tournamentRowTitle } from './lobbyRow';
import type { LobbyTournament } from '../types';

const base: LobbyTournament = {
  id: 't1',
  ownerId: '@bo:x',
  status: 'member',
  invitedBy: null,
  run: 'registering',
  field: 90,
  buyIn: 500,
  level: 0,
  entrants: 3,
  left: null,
  me: { status: 'registered', place: null },
  createdAt: 0,
};

describe('tournament lobby rows', () => {
  it('names the owner, the field and the buy-in, so two of theirs differ', () => {
    expect(tournamentRowTitle(base, false, 'bo')).toBe("bo's tournament · 90 players · 500 buy-in");
    expect(tournamentRowTitle({ ...base, field: 45, buyIn: 0 }, true, 'me')).toBe(
      'Your tournament · 45 players · free'
    );
  });

  it('says whether it takes entries or runs, and where I stand', () => {
    expect(tournamentRowDetail(base)).toBe('Taking entries · 3 entered · you are in');
    expect(
      tournamentRowDetail({
        ...base,
        run: 'running',
        level: 5,
        left: 31,
        me: { status: 'out', place: 14 },
      })
    ).toBe('Running · level 6 · 31 of 90 left · you finished #14');
    expect(tournamentRowDetail({ ...base, run: 'running', left: 80, me: null })).toBe(
      'Running · level 1 · 80 of 90 left · watching'
    );
  });
});
