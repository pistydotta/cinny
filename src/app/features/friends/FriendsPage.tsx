import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAtomValue } from 'jotai';
import { Box, Icon, Icons, Input, Scroll, Spinner, Text, color, config } from 'folds';
import { Page, PageContent, PageContentCenter } from '../../components/page';
import { useMatrixClient } from '../../hooks/useMatrixClient';
import { ScreenSize, useScreenSizeContext } from '../../hooks/useScreenSize';
import { getHomePath } from '../../pages/pathUtils';
import { roomsInCallAtom } from '../call-indicator/RoomsInCallTracker';
import { uniqueCallUserIds } from '../room-nav/callMembers';
import { useLiveTables } from '../games/useLiveTables';
import { liveGameName } from '../games/liveText';
import { EmptyState } from '../forge-theme/EmptyState';
import { ListPanel, ListSection } from '../forge-theme/ListPanel';
import { PageHeader, PageTab, PageTabs } from '../forge-theme/PageHeader';
import { isOnline, sortFriends } from './presence';
import { useFriends } from './useFriends';
import { friendDisplayName } from './userDisplay';
import { matchesQuery } from './friendActivity';
import { FriendRow } from './FriendRow';
import { PendingRow } from './PendingRow';
import { AddFriend } from './AddFriend';
import { FriendsPoller } from './FriendsPoller';
import { InviteLink } from '../invites/InviteLink';
import { tr } from '../translation/tr';
import * as css from './friends.css';

type Tab = 'all' | 'online';

// Who's in a call in one of our rooms, by user: the room's name.
const useFriendsInCalls = (): Map<string, string> => {
  const mx = useMatrixClient();
  const inCall = useAtomValue(roomsInCallAtom);
  const calls = new Map<string, string>();
  inCall.forEach((roomId) => {
    const room = mx.getRoom(roomId);
    if (!room) return;
    uniqueCallUserIds(mx.matrixRTC.getRoomSession(room).memberships).forEach((userId) => {
      if (!calls.has(userId)) calls.set(userId, room.name);
    });
  });
  return calls;
};

// Amigos: one page. The friends on the left, grouped as requests, online and offline; adding
// someone and sign-up links in a column on the right that's always there
// (docs/design-direction.md, "Friends page").
export function FriendsPage() {
  const mx = useMatrixClient();
  const navigate = useNavigate();
  const screenSize = useScreenSizeContext();
  const { lists, error } = useFriends();
  const [tab, setTab] = useState<Tab>('all');
  const [query, setQuery] = useState('');
  const calls = useFriendsInCalls();
  const { tables } = useLiveTables();

  const games = new Map<string, string>();
  tables.forEach((table) =>
    table.players.forEach((userId) => {
      if (!games.has(userId)) games.set(userId, liveGameName(table.game));
    })
  );

  const matches = ({ userId }: { userId: string }) =>
    matchesQuery(query, friendDisplayName(mx, userId), userId);
  const presenceOf = (userId: string) => mx.getUser(userId)?.presence;

  const friends = lists
    ? sortFriends(lists.friends, presenceOf, (id) => friendDisplayName(mx, id)).filter(matches)
    : [];
  const online = friends.filter((f) => isOnline(presenceOf(f.userId)));
  const offline = friends.filter((f) => !isOnline(presenceOf(f.userId)));
  const incoming = lists?.incoming.filter(matches) ?? [];
  const outgoing = lists?.outgoing.filter(matches) ?? [];
  const requests = incoming.length + outgoing.length;

  const nobody = lists && lists.friends.length === 0 && requests === 0;
  const nothingShown =
    lists &&
    !nobody &&
    requests === 0 &&
    online.length === 0 &&
    (tab === 'online' || offline.length === 0);

  const renderList = () => {
    if (!lists) {
      return error ? null : (
        <Box justifyContent="Center" style={{ padding: config.space.S700 }}>
          <Spinner variant="Secondary" />
        </Box>
      );
    }
    if (nobody) {
      return (
        <EmptyState icon={Icons.User} title={tr('friends.none_yet', 'No friends yet')}>
          {tr('friends.none_yet_line', 'Add someone by their username to see them here.')}
        </EmptyState>
      );
    }
    return (
      <>
        {requests > 0 && (
          <ListSection label={tr('friends.requests_n', 'Requests · {{n}}', { n: requests })}>
            <ListPanel>
              {incoming.map((r) => (
                <PendingRow key={r.userId} userId={r.userId} direction="incoming" />
              ))}
              {outgoing.map((r) => (
                <PendingRow key={r.userId} userId={r.userId} direction="outgoing" />
              ))}
            </ListPanel>
          </ListSection>
        )}
        {online.length > 0 && (
          <ListSection label={tr('friends.online_n', 'Online · {{n}}', { n: online.length })}>
            <ListPanel>
              {online.map((f) => (
                <FriendRow
                  key={f.userId}
                  userId={f.userId}
                  call={calls.get(f.userId)}
                  game={games.get(f.userId)}
                />
              ))}
            </ListPanel>
          </ListSection>
        )}
        {tab === 'all' && offline.length > 0 && (
          <ListSection label={tr('friends.offline_n', 'Offline · {{n}}', { n: offline.length })}>
            <ListPanel>
              {offline.map((f) => (
                <FriendRow key={f.userId} userId={f.userId} />
              ))}
            </ListPanel>
          </ListSection>
        )}
        {nothingShown &&
          (query.trim() ? (
            <EmptyState icon={Icons.Search} title={tr('friends.no_match', 'Nobody found')}>
              {tr('friends.no_match_line', 'No friend matches “{{query}}”.', {
                query: query.trim(),
              })}
            </EmptyState>
          ) : (
            <EmptyState icon={Icons.User} title={tr('friends.none_online', 'No friends online')}>
              {tr('friends.none_online_line', 'Friends who are online show up here.')}
            </EmptyState>
          ))}
      </>
    );
  };

  return (
    <Page>
      {/* On mobile the sidebar (and its FriendsTab poller) is hidden on this route. */}
      {screenSize === ScreenSize.Mobile && <FriendsPoller />}
      <Box grow="Yes">
        <Scroll hideTrack visibility="Hover">
          <PageContent>
            <PageContentCenter>
              <Box direction="Column" gap="500">
                <PageHeader
                  title={tr('friends.title', 'Friends')}
                  onBack={() => navigate(getHomePath())}
                  tabs={
                    <PageTabs label={tr('friends.title', 'Friends')}>
                      <PageTab selected={tab === 'all'} onClick={() => setTab('all')}>
                        {tr('friends.tab.all', 'All')}
                      </PageTab>
                      <PageTab selected={tab === 'online'} onClick={() => setTab('online')}>
                        {tr('friends.tab.online', 'Online')}
                      </PageTab>
                    </PageTabs>
                  }
                  action={
                    <Input
                      className={css.Search}
                      type="search"
                      size="300"
                      radii="300"
                      variant="SurfaceVariant"
                      value={query}
                      onChange={(evt) => setQuery(evt.currentTarget.value)}
                      placeholder={tr('friends.search', 'Search friends')}
                      aria-label={tr('friends.search', 'Search friends')}
                      before={<Icon size="100" src={Icons.Search} />}
                    />
                  }
                />
                {error && (
                  <Box
                    role="alert"
                    alignItems="Center"
                    gap="200"
                    style={{
                      padding: config.space.S300,
                      borderRadius: config.radii.R400,
                      backgroundColor: color.Warning.Container,
                      color: color.Warning.OnContainer,
                    }}
                  >
                    <Icon size="100" src={Icons.Warning} />
                    <Text size="T300">
                      {tr('friends.service_down', "Couldn't reach the friends service. Retrying…")}
                    </Text>
                  </Box>
                )}
                <div className={css.Layout}>
                  <div className={css.List}>{renderList()}</div>
                  <aside className={css.Aside}>
                    <AddFriend />
                    <InviteLink />
                  </aside>
                </div>
              </Box>
            </PageContentCenter>
          </PageContent>
        </Scroll>
      </Box>
    </Page>
  );
}
