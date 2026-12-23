import { generatePath, Path } from 'react-router-dom';
import {
  DIRECT_CREATE_PATH,
  DIRECT_PATH,
  DIRECT_ROOM_PATH,
  EXPLORE_FEATURED_PATH,
  EXPLORE_PATH,
  EXPLORE_SERVER_PATH,
  HOME_CREATE_PATH,
  HOME_JOIN_PATH,
  HOME_PATH,
  HOME_ROOM_PATH,
  HOME_SEARCH_PATH,
  HOME_FEEDBACK_PATH,
  HOME_COFFEE_PATH,
  ABOUT_PATH,
  HOME_OVERVIEW_PATH,
  LOGIN_PATH,
  INBOX_INVITES_PATH,
  INBOX_NOTIFICATIONS_PATH,
  INBOX_PATH,
  FRIENDS_PATH,
  GUEST_PATH,
  REGISTER_PATH,
  RESET_PASSWORD_PATH,
  ROOT_PATH,
  SPACE_LOBBY_PATH,
  SPACE_PATH,
  SPACE_ROOM_PATH,
  SPACE_SEARCH_PATH,
  CREATE_PATH,
  GAMES_PATH,
  GAMES_POKER_PATH,
  GAMES_POKER_PRACTICE_PATH,
  GAMES_CHESS_COMPUTER_PATH,
  GAMES_POKER_TOURNAMENT_PATH,
  GAMES_POKER_JOIN_PATH,
  GAMES_POKER_TABLE_PATH,
  GAMES_IDLE_PATH,
  GAMES_HORDE_PATH,
  GAMES_FOOTBALL_PATH,
  GAMES_FOOTBALL_MATCH_PATH,
  GAMES_FOOTBALL_CUP_PATH,
  ADMIN_PATH,
  ADMIN_SECTION_PATH,
} from './paths';
import { trimLeadingSlash, trimTrailingSlash } from '../utils/common';
import { HashRouterConfig } from '../hooks/useClientConfig';

export const joinPathComponent = (path: Path): string => path.pathname + path.search + path.hash;

export const withSearchParam = <T extends Record<string, string>>(
  path: string,
  searchParam: T
): string => {
  const params = new URLSearchParams(searchParam);

  return `${path}?${params}`;
};
export const encodeSearchParamValueArray = (ids: string[]): string => ids.join(',');
export const decodeSearchParamValueArray = (idsParam: string): string[] => idsParam.split(',');

export const getOriginBaseUrl = (hashRouterConfig?: HashRouterConfig): string => {
  const baseUrl = `${trimTrailingSlash(window.location.origin)}${import.meta.env.BASE_URL}`;

  if (hashRouterConfig?.enabled) {
    return `${trimTrailingSlash(baseUrl)}/#${hashRouterConfig.basename}`;
  }

  return baseUrl;
};

export const withOriginBaseUrl = (baseUrl: string, path: string): string =>
  `${trimTrailingSlash(baseUrl)}${path}`;

export const getAppPathFromHref = (baseUrl: string, href: string): string => {
  // if hash is in baseUrl means we are using hashRouter
  const baseHashIndex = baseUrl.indexOf('#');
  if (baseHashIndex > -1) {
    const hrefHashIndex = href.indexOf('#');
    // href may/not have "/" around "#"
    // we need to take care of this when extracting app path
    const trimmedBaseUrl = trimLeadingSlash(baseUrl.slice(baseHashIndex + 1));
    const trimmedHref = trimLeadingSlash(href.slice(hrefHashIndex + 1));

    const appPath = trimmedHref.slice(trimmedBaseUrl.length);
    return `/${trimLeadingSlash(appPath)}`;
  }

  return href.slice(trimTrailingSlash(baseUrl).length);
};

export const getRootPath = (): string => ROOT_PATH;

export const getLoginPath = (server?: string): string => {
  const params = server ? { server: encodeURIComponent(server) } : undefined;
  return generatePath(LOGIN_PATH, params);
};

export const getRegisterPath = (server?: string): string => {
  const params = server ? { server: encodeURIComponent(server) } : undefined;
  return generatePath(REGISTER_PATH, params);
};

export const getGuestPath = (server?: string): string => {
  const params = server ? { server: encodeURIComponent(server) } : undefined;
  return generatePath(GUEST_PATH, params);
};

export const getResetPasswordPath = (server?: string): string => {
  const params = server ? { server: encodeURIComponent(server) } : undefined;
  return generatePath(RESET_PASSWORD_PATH, params);
};

export const getHomePath = (): string => HOME_PATH;
export const getHomeCreatePath = (): string => HOME_CREATE_PATH;
export const getHomeJoinPath = (): string => HOME_JOIN_PATH;
export const getHomeSearchPath = (): string => HOME_SEARCH_PATH;
export const getHomeFeedbackPath = (): string => HOME_FEEDBACK_PATH;
export const getHomeCoffeePath = (): string => HOME_COFFEE_PATH;
export const getAboutPath = (): string => ABOUT_PATH;
export const getHomeOverviewPath = (): string => HOME_OVERVIEW_PATH;
export const getHomeRoomPath = (roomIdOrAlias: string, eventId?: string): string => {
  const params = {
    roomIdOrAlias: encodeURIComponent(roomIdOrAlias),
    eventId: eventId ? encodeURIComponent(eventId) : null,
  };

  return generatePath(HOME_ROOM_PATH, params);
};

export const getDirectPath = (): string => DIRECT_PATH;
export const getDirectCreatePath = (): string => DIRECT_CREATE_PATH;
export const getDirectRoomPath = (roomIdOrAlias: string, eventId?: string): string => {
  const params = {
    roomIdOrAlias: encodeURIComponent(roomIdOrAlias),
    eventId: eventId ? encodeURIComponent(eventId) : null,
  };

  return generatePath(DIRECT_ROOM_PATH, params);
};

export const getSpacePath = (spaceIdOrAlias: string): string => {
  const params = {
    spaceIdOrAlias: encodeURIComponent(spaceIdOrAlias),
  };

  return generatePath(SPACE_PATH, params);
};
export const getSpaceLobbyPath = (spaceIdOrAlias: string): string => {
  const params = {
    spaceIdOrAlias: encodeURIComponent(spaceIdOrAlias),
  };
  return generatePath(SPACE_LOBBY_PATH, params);
};
export const getSpaceSearchPath = (spaceIdOrAlias: string): string => {
  const params = {
    spaceIdOrAlias: encodeURIComponent(spaceIdOrAlias),
  };
  return generatePath(SPACE_SEARCH_PATH, params);
};
export const getSpaceRoomPath = (
  spaceIdOrAlias: string,
  roomIdOrAlias: string,
  eventId?: string
): string => {
  const params = {
    spaceIdOrAlias: encodeURIComponent(spaceIdOrAlias),
    roomIdOrAlias: encodeURIComponent(roomIdOrAlias),
    eventId: eventId ? encodeURIComponent(eventId) : null,
  };

  return generatePath(SPACE_ROOM_PATH, params);
};

export const getExplorePath = (): string => EXPLORE_PATH;
export const getExploreFeaturedPath = (): string => EXPLORE_FEATURED_PATH;
export const getExploreServerPath = (server: string): string => {
  const params = {
    server: encodeURIComponent(server),
  };
  return generatePath(EXPLORE_SERVER_PATH, params);
};

export const getCreatePath = (): string => CREATE_PATH;

export const getGamesPath = (): string => GAMES_PATH;
// Admin's own page; a section (accounts, guests, servers…) opens on it.
export const getAdminPath = (section?: string): string =>
  section ? generatePath(ADMIN_SECTION_PATH, { section }) : ADMIN_PATH;
export const getGamesPokerPath = (): string => GAMES_POKER_PATH;
export const getGamesIdlePath = (): string => GAMES_IDLE_PATH;
export const getGamesHordePath = (): string => GAMES_HORDE_PATH;
export const getGamesFootballPath = (): string => GAMES_FOOTBALL_PATH;
export const getGamesFootballMatchPath = (matchId: string): string =>
  generatePath(GAMES_FOOTBALL_MATCH_PATH, { matchId: encodeURIComponent(matchId) });
export const getGamesFootballCupPath = (cupId: string): string =>
  generatePath(GAMES_FOOTBALL_CUP_PATH, { cupId: encodeURIComponent(cupId) });
export const getGamesTableGamePath = (
  kind: 'truco' | 'fodinha' | 'chess',
  tableId?: string
): string => `/games/${kind}/${tableId ? `table/${encodeURIComponent(tableId)}/` : ''}`;
export const getGamesChessComputerPath = (): string => GAMES_CHESS_COMPUTER_PATH;
export const getGamesPokerPracticePath = (): string => GAMES_POKER_PRACTICE_PATH;
export const getGamesPokerTournamentPath = (): string => GAMES_POKER_TOURNAMENT_PATH;
export const getGamesPokerTablePath = (tableId: string): string =>
  generatePath(GAMES_POKER_TABLE_PATH, { tableId: encodeURIComponent(tableId) });
export const getGamesPokerJoinPath = (token: string): string =>
  generatePath(GAMES_POKER_JOIN_PATH, { token: encodeURIComponent(token) });

export const getInboxPath = (): string => INBOX_PATH;
export const getFriendsPath = (): string => FRIENDS_PATH;
export const getInboxNotificationsPath = (): string => INBOX_NOTIFICATIONS_PATH;
export const getInboxInvitesPath = (): string => INBOX_INVITES_PATH;
