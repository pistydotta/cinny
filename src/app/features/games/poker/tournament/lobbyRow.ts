import { tr } from '../../../translation/tr';
import { formatChips, LobbyTournament } from '../types';

// What a tournament's row in the poker lobby says. Every row used to read "X's tournament",
// so two of the same person's looked like copies: the row now says which one it is.

export const tournamentRowTitle = (t: LobbyTournament, mine: boolean, ownerName: string) =>
  [
    mine
      ? tr('tourney.lobby.yours', 'Your tournament')
      : tr('tourney.lobby.of', "{{name}}'s tournament", { name: ownerName }),
    tr('game_invites.tournament.field', '{{n}} players', { n: t.field }),
    t.buyIn > 0
      ? tr('game_invites.tournament.buy_in', '{{coins}} buy-in', { coins: formatChips(t.buyIn) })
      : tr('game_invites.tournament.free', 'free'),
  ].join(' · ');

const meText = (me: LobbyTournament['me']) => {
  if (!me) return tr('tourney.lobby.watching', 'watching');
  if (me.status === 'registered') return tr('tourney.lobby.entered', 'you are in');
  if (me.status === 'playing') return tr('tourney.lobby.playing', 'you are playing');
  return me.place
    ? tr('tourney.lobby.out_place', 'you finished #{{place}}', { place: me.place })
    : tr('tourney.lobby.out', 'you are out');
};

export const tournamentRowDetail = (t: LobbyTournament) => {
  const state =
    t.run === 'registering'
      ? tr('tourney.lobby.registering', 'Taking entries · {{n}} entered', { n: t.entrants })
      : tr('tourney.lobby.running', 'Running · level {{level}} · {{left}} of {{field}} left', {
          level: t.level + 1,
          left: t.left ?? t.field,
          field: t.field,
        });
  return `${state} · ${meText(t.me)}`;
};
