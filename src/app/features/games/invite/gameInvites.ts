import { createApiRequest } from '../../../utils/blazeroomApi';
import {
  getGamesFootballMatchPath,
  getGamesPokerTablePath,
  getGamesTableGamePath,
} from '../../../pages/pathUtils';
import { tr } from '../../translation/tr';
import { gameName } from '../table-games/text';
import { GameKind } from '../table-games/types';
import { teamById } from '../football/engine/teams';
import { formatChips } from '../poker/types';

// Every game's invites in one list (api/src/gameInvites.js, docs/game-invites.md): the Games
// page and each lobby draw the same rows from it, and a new one shows as a toast.

type Base = { id: string; from: string; at: number };

export type GameInvite =
  | (Base & { game: 'poker'; name: string; smallBlind: number; bigBlind: number; members: number })
  | (Base & { game: 'tournament'; field: number; buyIn: number; entrants: number })
  | (Base & {
      game: GameKind;
      name: string;
      stake: number;
      capacity: number;
      players: number;
      clock?: { minutes: number; increment: number } | null;
      ownerColor?: 'w' | 'b';
    })
  | (Base & {
      game: 'football';
      teams: [string, string];
      perSide: number;
      halfMinutes: number;
      players: number;
    });

export type InviteGame = GameInvite['game'];

export const createGameInvitesApi = (getToken: () => string | null) => {
  const request = createApiRequest(getToken);
  return {
    list: async (): Promise<GameInvite[]> =>
      (await (await request('/api/game-invites', 'GET')).json()).invites,
    decline: async (invite: Pick<GameInvite, 'game' | 'id'>): Promise<void> => {
      await request('/api/game-invites/decline', 'POST', { game: invite.game, id: invite.id });
    },
  };
};

export const inviteKey = (invite: Pick<GameInvite, 'game' | 'id'>) => `${invite.game}:${invite.id}`;

export const inviteGameName = (invite: GameInvite): string => {
  if (invite.game === 'poker') return 'Poker';
  if (invite.game === 'tournament') return tr('game_invites.game.tournament', 'Poker tournament');
  if (invite.game === 'football') return tr('football.title', 'FIFUMA');
  return gameName(invite.game);
};

const seats = (taken: number, of: number) =>
  tr('game_invites.seats', '{{taken}} of {{of}} seats', { taken, of });

// The line under the row's title: what you'd be joining.
export const inviteDetail = (invite: GameInvite): string => {
  switch (invite.game) {
    case 'poker':
      return [
        invite.name,
        tr('games.table.blinds', 'Blinds {{small}}/{{big}}', {
          small: invite.smallBlind,
          big: invite.bigBlind,
        }),
        tr('games.lobby.members', '{{count}} in the room', { count: invite.members }),
      ].join(' · ');
    case 'tournament':
      return [
        tr('game_invites.tournament.field', '{{n}} players', { n: invite.field }),
        invite.buyIn > 0
          ? tr('game_invites.tournament.buy_in', '{{coins}} buy-in', {
              coins: formatChips(invite.buyIn),
            })
          : tr('game_invites.tournament.free', 'free'),
        tr('game_invites.tournament.entered', '{{n}} entered', { n: invite.entrants }),
      ].join(' · ');
    case 'football': {
      const [home, away] = invite.teams.map((t) => teamById(t).name);
      return [
        `${home} × ${away}`,
        tr('game_invites.football.size', '{{n}} a side', { n: invite.perSide }),
        seats(invite.players, invite.perSide * 2),
      ].join(' · ');
    }
    default: {
      const parts = [invite.name, seats(invite.players, invite.capacity)];
      if (invite.game === 'chess') {
        parts[1] = invite.clock ? `${invite.clock.minutes}+${invite.clock.increment}` : '∞';
        // The person invited takes the colour the creator left.
        parts.push(
          invite.ownerColor === 'b'
            ? tr('game_invites.chess.white', 'you play white')
            : tr('game_invites.chess.black', 'you play black')
        );
      } else if (invite.stake > 0) {
        parts.push(
          tr('game_invites.stake', '{{coins}} stake', { coins: formatChips(invite.stake) })
        );
      }
      return parts.join(' · ');
    }
  }
};

// Where saying yes takes you. A tournament opens its waiting room, where entering pays.
export const invitePath = (invite: GameInvite): string => {
  if (invite.game === 'poker' || invite.game === 'tournament')
    return getGamesPokerTablePath(invite.id);
  if (invite.game === 'football') return getGamesFootballMatchPath(invite.id);
  return getGamesTableGamePath(invite.game, invite.id);
};

// The invites a lobby shows: its own games'.
export const invitesOf = (invites: GameInvite[], games: InviteGame[]) =>
  invites.filter((i) => games.includes(i.game));

// Those in `next` that weren't in `prev`, for the toast. The first list after loading has no
// `prev`: those are old news.
export const arrivedInvites = (prev: GameInvite[] | undefined, next: GameInvite[]) => {
  if (!prev) return [];
  const seen = new Set(prev.map((i) => `${inviteKey(i)}@${i.at}`));
  return next.filter((i) => !seen.has(`${inviteKey(i)}@${i.at}`));
};
