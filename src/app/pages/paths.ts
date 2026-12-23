export const ROOT_PATH = '/';

export type LoginPathSearchParams = {
  username?: string;
  email?: string;
  loginToken?: string;
};
export const LOGIN_PATH = '/login/:server?/';

export type RegisterPathSearchParams = {
  username?: string;
  email?: string;
  token?: string;
};
export const REGISTER_PATH = '/register/:server?/';

export const GUEST_PATH = '/guest/:server?/';

export type ResetPasswordPathSearchParams = {
  email?: string;
};
export const RESET_PASSWORD_PATH = '/reset-password/:server?/';

export const _CREATE_PATH = 'create/';
export const _JOIN_PATH = 'join/';
export const _LOBBY_PATH = 'lobby/';
/**
 * array of rooms and senders mxId assigned
 * to search param as string should be "," separated
 * Like: url?rooms=!one:server,!two:server
 */
export type _SearchPathSearchParams = {
  global?: string;
  term?: string;
  order?: string;
  rooms?: string;
  senders?: string;
};
export const _SEARCH_PATH = 'search/';

export type _RoomSearchParams = {
  /* comma separated string of servers */
  viaServers?: string;
};
export const _ROOM_PATH = ':roomIdOrAlias/:eventId?/';

export const HOME_PATH = '/home/';
export const HOME_CREATE_PATH = `/home/${_CREATE_PATH}`;
export const HOME_JOIN_PATH = `/home/${_JOIN_PATH}`;
export const HOME_SEARCH_PATH = `/home/${_SEARCH_PATH}`;
export const HOME_ROOM_PATH = `/home/${_ROOM_PATH}`;
export const _FEEDBACK_PATH = 'feedback/';
export const HOME_FEEDBACK_PATH = `/home/${_FEEDBACK_PATH}`;
export const _COFFEE_PATH = 'coffee/';
export const HOME_COFFEE_PATH = `/home/${_COFFEE_PATH}`;
export const _OVERVIEW_PATH = 'overview/';
export const HOME_OVERVIEW_PATH = `/home/${_OVERVIEW_PATH}`;

export const ABOUT_PATH = '/about/';

export const DIRECT_PATH = '/direct/';
export type DirectCreateSearchParams = {
  userId?: string;
};
export const DIRECT_CREATE_PATH = `/direct/${_CREATE_PATH}`;
export const DIRECT_ROOM_PATH = `/direct/${_ROOM_PATH}`;

export const SPACE_PATH = '/:spaceIdOrAlias/';
export const SPACE_LOBBY_PATH = `/:spaceIdOrAlias/${_LOBBY_PATH}`;
export const SPACE_SEARCH_PATH = `/:spaceIdOrAlias/${_SEARCH_PATH}`;
export const SPACE_ROOM_PATH = `/:spaceIdOrAlias/${_ROOM_PATH}`;

export const _FEATURED_PATH = 'featured/';
export const _SERVER_PATH = ':server/';
export const EXPLORE_PATH = '/explore/';
export const EXPLORE_FEATURED_PATH = `/explore/${_FEATURED_PATH}`;

export type ExploreServerPathSearchParams = {
  limit?: string;
  since?: string;
  term?: string;
  type?: string;
  instance?: string;
};
export const EXPLORE_SERVER_PATH = `/explore/${_SERVER_PATH}`;

export const CREATE_PATH = '/create';

export const _POKER_PATH = 'poker/';
export const GAMES_PATH = '/games/';
export const ADMIN_PATH = '/admin/';
export const ADMIN_SECTION_PATH = '/admin/:section/';
export const GAMES_POKER_PATH = `/games/${_POKER_PATH}`;
export const GAMES_POKER_PRACTICE_PATH = `/games/${_POKER_PATH}practice/`;
export const GAMES_POKER_TOURNAMENT_PATH = `/games/${_POKER_PATH}tournament/`;
export const GAMES_POKER_TABLE_PATH = `/games/${_POKER_PATH}table/:tableId/`;
export const GAMES_POKER_JOIN_PATH = `/games/${_POKER_PATH}join/:token/`;
export const GAMES_IDLE_PATH = '/games/idle/';
export const GAMES_HORDE_PATH = '/games/horde/';
export const GAMES_FOOTBALL_PATH = '/games/football/';
export const GAMES_FOOTBALL_MATCH_PATH = '/games/football/match/:matchId/';
export const GAMES_FOOTBALL_CUP_PATH = '/games/football/cup/:cupId/';
export const GAMES_TRUCO_PATH = '/games/truco/';
export const GAMES_FODINHA_PATH = '/games/fodinha/';
export const GAMES_CHESS_PATH = '/games/chess/';
export const GAMES_CHESS_COMPUTER_PATH = '/games/chess/computer/';

export const _NOTIFICATIONS_PATH = 'notifications/';
export const _INVITES_PATH = 'invites/';
export const INBOX_PATH = '/inbox/';
export const FRIENDS_PATH = '/friends/';
export type InboxNotificationsPathSearchParams = {
  only?: string;
};
export const INBOX_NOTIFICATIONS_PATH = `/inbox/${_NOTIFICATIONS_PATH}`;
export const INBOX_INVITES_PATH = `/inbox/${_INVITES_PATH}`;

export const SPACE_SETTINGS_PATH = '/space-settings/';

export const ROOM_SETTINGS_PATH = '/room-settings/';
