import React, { useMemo } from 'react';
import { createRoot } from 'react-dom/client';
import { Provider as JotaiProvider } from 'jotai';
import { enableMapSet } from 'immer';
import {
  OverlayContainerProvider,
  PopOutContainerProvider,
  TooltipContainerProvider,
  configClass,
  varsClass,
} from 'folds';
import {
  Outlet,
  Route,
  RouterProvider,
  createBrowserRouter,
  createRoutesFromElements,
} from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import '@fontsource/inter/variable.css';
import 'folds/dist/style.css';
import '../index.css';
import '../app/i18n';
import '../app/features/forge-theme/shell.css';
import { DarkTheme } from '../app/hooks/useTheme';
import { MatrixClientProvider } from '../app/hooks/useMatrixClient';
import { SpecVersionsProvider } from '../app/hooks/useSpecVersions';
import { ScreenSizeProvider, useScreenSize } from '../app/hooks/useScreenSize';
import { MobileFriendlyClientNav } from '../app/pages/MobileFriendly';
import { AndroidGameScreen } from '../app/features/android-app/AndroidGameScreen';
import {
  FootballGamePage,
  GamesHubPage,
  HordeGamePage,
  IdleGamePage,
  PokerLobbyPage,
  PokerPracticePage,
  PokerTablePage,
  PokerTournamentPage,
} from '../app/pages/client/games';
import { TableGamesPage } from '../app/features/games/table-games/TableGamesPage';
import { ChessPage } from '../app/features/games/chess/ChessPage';
import {
  GAMES_CHESS_COMPUTER_PATH,
  GAMES_CHESS_PATH,
  GAMES_FODINHA_PATH,
  GAMES_FOOTBALL_PATH,
  GAMES_HORDE_PATH,
  GAMES_IDLE_PATH,
  GAMES_PATH,
  GAMES_POKER_PATH,
  GAMES_POKER_PRACTICE_PATH,
  GAMES_POKER_TABLE_PATH,
  GAMES_POKER_TOURNAMENT_PATH,
  GAMES_TRUCO_PATH,
} from '../app/pages/paths';

// The real game screens with a stubbed login, for looking at them at phone sizes. A blank 66px
// strip stands in for the rail and hides when the app's would. See docs/games-on-phones.md.
enableMapSet();
document.body.classList.add(configClass, varsClass, ...DarkTheme.classNames);

const userId = '@ana:local.test';
const real: Record<string, unknown> = {
  getUserId: () => userId,
  getSafeUserId: () => userId,
  getAccessToken: () => 'u-ana',
  getUser: (id: string) => ({ userId: id, displayName: id.replace(/^@|:.*$/g, '') }),
  getRooms: () => [],
  getVisibleRooms: () => [],
  getProfileInfo: async () => ({ displayname: 'Ana' }),
  mxcUrlToHttp: () => null,
  getHomeserverUrl: () => window.location.origin,
  baseUrl: window.location.origin,
};
const mx = new Proxy(real, {
  get: (o, k: string) => (k in o ? o[k] : () => undefined),
}) as never;

function Shell() {
  return (
    <div style={{ display: 'flex', flexGrow: 1, minHeight: 0 }}>
      <MobileFriendlyClientNav>
        <div style={{ width: 66, flexShrink: 0, background: '#101114' }} />
      </MobileFriendlyClientNav>
      <div style={{ display: 'flex', flexGrow: 1, minWidth: 0 }}>
        <Outlet />
      </div>
      <AndroidGameScreen />
    </div>
  );
}

const routes = () =>
  createBrowserRouter(
    createRoutesFromElements(
      <Route loader={() => null} element={<Shell />}>
        <Route path={GAMES_PATH} element={<GamesHubPage />} />
        <Route path={GAMES_POKER_PATH} element={<PokerLobbyPage />} />
        <Route path={GAMES_POKER_PRACTICE_PATH} element={<PokerPracticePage />} />
        <Route path={GAMES_POKER_TOURNAMENT_PATH} element={<PokerTournamentPage />} />
        <Route path={GAMES_POKER_TABLE_PATH} element={<PokerTablePage />} />
        <Route path={GAMES_IDLE_PATH} element={<IdleGamePage />} />
        <Route path={GAMES_HORDE_PATH} element={<HordeGamePage />} />
        <Route path={GAMES_FOOTBALL_PATH} element={<FootballGamePage />} />
        <Route path={GAMES_TRUCO_PATH} element={<TableGamesPage key="truco" kind="truco" />} />
        <Route
          path={`${GAMES_TRUCO_PATH}table/:tableId/`}
          element={<TableGamesPage key="truco-table" kind="truco" />}
        />
        <Route
          path={GAMES_FODINHA_PATH}
          element={<TableGamesPage key="fodinha" kind="fodinha" />}
        />
        <Route
          path={`${GAMES_FODINHA_PATH}table/:tableId/`}
          element={<TableGamesPage key="fodinha-table" kind="fodinha" />}
        />
        <Route path={GAMES_CHESS_PATH} element={<ChessPage key="chess" />} />
        <Route
          path={`${GAMES_CHESS_PATH}table/:tableId/`}
          element={<ChessPage key="chess-table" />}
        />
        <Route
          path={GAMES_CHESS_COMPUTER_PATH}
          element={<ChessPage key="chess-computer" computer />}
        />
        <Route path="*" element={<div>lost: {window.location.pathname}</div>} />
      </Route>
    )
  );

const queryClient = new QueryClient();

function App() {
  const size = useScreenSize();
  // As App.tsx does: a new router whenever the screen size class changes.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const router = useMemo(routes, [size]);
  const portal = document.getElementById('portalContainer') ?? undefined;
  return (
    <TooltipContainerProvider value={portal}>
      <PopOutContainerProvider value={portal}>
        <OverlayContainerProvider value={portal}>
          <ScreenSizeProvider value={size}>
            <QueryClientProvider client={queryClient}>
              <JotaiProvider>
                <MatrixClientProvider value={mx}>
                  <SpecVersionsProvider value={{ versions: ['v1.11'] }}>
                    <RouterProvider router={router} />
                  </SpecVersionsProvider>
                </MatrixClientProvider>
              </JotaiProvider>
            </QueryClientProvider>
          </ScreenSizeProvider>
        </OverlayContainerProvider>
      </PopOutContainerProvider>
    </TooltipContainerProvider>
  );
}

createRoot(document.getElementById('root') as HTMLElement).render(<App />);
