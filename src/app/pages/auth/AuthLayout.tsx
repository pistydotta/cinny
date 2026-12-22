import React, { useCallback, useEffect } from 'react';
import { Box, Scroll, Spinner, Text, color } from 'folds';
import {
  Outlet,
  generatePath,
  matchPath,
  useLocation,
  useNavigate,
  useParams,
} from 'react-router-dom';
import classNames from 'classnames';

import { AuthFooter } from './AuthFooter';
import * as css from './styles.css';
import * as PatternsCss from '../../styles/Patterns.css';
import {
  clientAllowedServer,
  clientDefaultServer,
  useClientConfig,
} from '../../hooks/useClientConfig';
import { AsyncStatus, useAsyncCallback } from '../../hooks/useAsyncCallback';
import { GUEST_PATH, LOGIN_PATH, REGISTER_PATH, RESET_PASSWORD_PATH } from '../paths';
import { ServerPicker } from './ServerPicker';
import { AuthBrand, AuthCardSkin, ServerChip } from '../../features/auth-card';
import {
  AuthAside,
  AuthBack,
  AuthPage,
  AuthSafety,
  AuthShowcase,
  AuthStage,
  AuthWelcome,
  useAuthStep,
} from '../../features/auth-showcase';
import { tr } from '../../features/translation/tr';
import { AutoDiscoveryAction, autoDiscovery } from '../../cs-api';
import { SpecVersionsLoader } from '../../components/SpecVersionsLoader';
import { SpecVersionsProvider } from '../../hooks/useSpecVersions';
import { AutoDiscoveryInfoProvider } from '../../hooks/useAutoDiscoveryInfo';
import { AuthFlowsLoader } from '../../components/AuthFlowsLoader';
import { AuthFlowsProvider } from '../../hooks/useAuthFlows';
import { AuthServerProvider } from '../../hooks/useAuthServer';
import { tryDecodeURIComponent } from '../../utils/dom';

const currentAuthPath = (pathname: string): string => {
  if (matchPath(LOGIN_PATH, pathname)) {
    return LOGIN_PATH;
  }
  if (matchPath(RESET_PASSWORD_PATH, pathname)) {
    return RESET_PASSWORD_PATH;
  }
  if (matchPath(REGISTER_PATH, pathname)) {
    return REGISTER_PATH;
  }
  if (matchPath(GUEST_PATH, pathname)) {
    return GUEST_PATH;
  }
  return LOGIN_PATH;
};

const authTitle = (authPath: string): string => {
  if (authPath === REGISTER_PATH) return tr('register.title', 'Register');
  if (authPath === RESET_PASSWORD_PATH) return tr('reset_password.title', 'Reset password');
  if (authPath === GUEST_PATH) return tr('guest.title', 'Enter as a guest');
  return tr('login.title', 'Log in to blazeroom');
};

function AuthLayoutLoading({ message }: { message: string }) {
  return (
    <Box justifyContent="Center" alignItems="Center" gap="200">
      <Spinner size="100" variant="Secondary" />
      <Text align="Center" size="T300">
        {message}
      </Text>
    </Box>
  );
}

function AuthLayoutError({ message }: { message: string }) {
  return (
    <Box justifyContent="Center" alignItems="Center" gap="200">
      <Text align="Center" style={{ color: color.Critical.Main }} size="T300">
        {message}
      </Text>
    </Box>
  );
}

export function AuthLayout() {
  const navigate = useNavigate();
  const location = useLocation();
  const { server: urlEncodedServer } = useParams();

  const clientConfig = useClientConfig();

  const defaultServer = clientDefaultServer(clientConfig);
  let server: string = urlEncodedServer ? tryDecodeURIComponent(urlEncodedServer) : defaultServer;

  if (!clientAllowedServer(clientConfig, server)) {
    server = defaultServer;
  }

  const [discoveryState, discoverServer] = useAsyncCallback(
    useCallback(async (serverName: string) => {
      const response = await autoDiscovery(fetch, serverName);
      return {
        serverName,
        response,
      };
    }, [])
  );

  useEffect(() => {
    if (server) discoverServer(server);
  }, [discoverServer, server]);

  // if server is mismatches with path server, update path
  // (keeping the query, e.g. ?token= from an invite link)
  useEffect(() => {
    if (!urlEncodedServer || tryDecodeURIComponent(urlEncodedServer) !== server) {
      navigate(
        {
          pathname: generatePath(currentAuthPath(location.pathname), {
            server: encodeURIComponent(server),
          }),
          search: location.search,
        },
        { replace: true }
      );
    }
  }, [urlEncodedServer, navigate, location, server]);

  const selectServer = useCallback(
    (newServer: string) => {
      if (newServer === server) {
        if (discoveryState.status === AsyncStatus.Loading) return;
        discoverServer(server);
        return;
      }
      navigate(
        generatePath(currentAuthPath(location.pathname), { server: encodeURIComponent(newServer) })
      );
    },
    [navigate, location, discoveryState, server, discoverServer]
  );

  const [autoDiscoveryError, autoDiscoveryInfo] =
    discoveryState.status === AsyncStatus.Success ? discoveryState.data.response : [];
  const serverList = clientConfig.homeserverList ?? [];

  const authPath = currentAuthPath(location.pathname);
  const asGuest = authPath === GUEST_PATH;
  // A reset-password link goes straight to its form, and so does a guest's link with a code.
  const welcomes = authPath !== RESET_PASSWORD_PATH && !asGuest;
  const { step, openForm, closeForm } = useAuthStep(!welcomes);
  const pathFor = (path: string) => generatePath(path, { server: encodeURIComponent(server) });

  return (
    <Scroll variant="Background" visibility="Hover" size="300" hideTrack>
      <Box
        className={classNames(css.AuthLayout, PatternsCss.BackgroundDotPattern, AuthPage)}
        direction="Column"
        alignItems="Center"
        justifyContent="SpaceBetween"
        gap="400"
      >
        <div className={AuthStage} data-step={step}>
          <div className={AuthAside}>
            {welcomes && <AuthBack onBack={closeForm} />}
            {asGuest && (
              <AuthBack
                onBack={() => {
                  closeForm();
                  navigate(pathFor(LOGIN_PATH));
                }}
              />
            )}
            <Box direction="Column" className={classNames(css.AuthCard, AuthCardSkin)}>
              <Box className={css.AuthCardContent} direction="Column">
                <Box direction="Column" gap="200">
                  <AuthBrand title={authTitle(authPath)} />
                  <ServerChip
                    server={server}
                    canChange={!!clientConfig.allowCustomHomeservers || serverList.length > 1}
                    forceOpen={discoveryState.status === AsyncStatus.Error || !!autoDiscoveryError}
                  >
                    <ServerPicker
                      server={server}
                      serverList={serverList}
                      allowCustomServer={clientConfig.allowCustomHomeservers}
                      onServerChange={selectServer}
                    />
                  </ServerChip>
                </Box>
                {discoveryState.status === AsyncStatus.Loading && (
                  <AuthLayoutLoading message={tr('auth.looking', 'Looking for the server...')} />
                )}
                {discoveryState.status === AsyncStatus.Error && (
                  <AuthLayoutError message={tr('auth.not_found', 'Could not find the server.')} />
                )}
                {autoDiscoveryError?.action === AutoDiscoveryAction.FAIL_PROMPT && (
                  <AuthLayoutError
                    message={tr(
                      'auth.unusable',
                      'Could not connect: the server settings look broken.'
                    )}
                  />
                )}
                {autoDiscoveryError?.action === AutoDiscoveryAction.FAIL_ERROR && (
                  <AuthLayoutError
                    message={tr(
                      'auth.unusable',
                      'Could not connect: the server settings look broken.'
                    )}
                  />
                )}
                {discoveryState.status === AsyncStatus.Success && autoDiscoveryInfo && (
                  <AuthServerProvider value={discoveryState.data.serverName}>
                    <AutoDiscoveryInfoProvider value={autoDiscoveryInfo}>
                      <SpecVersionsLoader
                        baseUrl={autoDiscoveryInfo['m.homeserver'].base_url}
                        fallback={() => (
                          <AuthLayoutLoading message={tr('auth.connecting', 'Connecting...')} />
                        )}
                        error={() => (
                          <AuthLayoutError
                            message={tr(
                              'auth.unavailable',
                              'Could not connect. The server may be down; try again in a few minutes.'
                            )}
                          />
                        )}
                      >
                        {(specVersions) => (
                          <SpecVersionsProvider value={specVersions}>
                            <AuthFlowsLoader
                              fallback={() => (
                                <AuthLayoutLoading message={tr('auth.loading', 'Loading...')} />
                              )}
                              error={() => (
                                <AuthLayoutError
                                  message={tr(
                                    'auth.flows_failed',
                                    'Could not load the login options. Try again in a few minutes.'
                                  )}
                                />
                              )}
                            >
                              {(authFlows) => (
                                <AuthFlowsProvider value={authFlows}>
                                  <Outlet />
                                </AuthFlowsProvider>
                              )}
                            </AuthFlowsLoader>
                          </SpecVersionsProvider>
                        )}
                      </SpecVersionsLoader>
                    </AutoDiscoveryInfoProvider>
                  </AuthServerProvider>
                )}
                {!asGuest && (
                  <AuthSafety
                    open={authPath === REGISTER_PATH}
                    place={authPath === REGISTER_PATH ? 'card' : undefined}
                  />
                )}
              </Box>
            </Box>
          </div>
          <AuthShowcase safety={authPath === REGISTER_PATH} />
          <AuthWelcome
            register={authPath === REGISTER_PATH}
            onLogin={() => openForm(pathFor(LOGIN_PATH))}
            onRegister={() => openForm(pathFor(REGISTER_PATH))}
            onGuest={() => openForm(pathFor(GUEST_PATH))}
          />
        </div>
        <AuthFooter />
      </Box>
    </Scroll>
  );
}
