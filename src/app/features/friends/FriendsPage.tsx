import React, { useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAtomValue } from 'jotai';
import { ChevronUp, Link2, Search, UserPlus } from 'lucide-react';
import { Box, Button, Icon, Icons, Input, Scroll, Spinner, Text, color, config } from 'folds';
import { Page } from '../../components/page';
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
  const [panel, setPanel] = useState<'add' | 'invite'>();
  const username = useRef<HTMLInputElement>(null);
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
    ? sortFriends(lists.friends, presenceOf, (id) => friendDisplayName(mx, id))
    : [];
  const present = ({ userId }: { userId: string }) => isOnline(presenceOf(userId));
  const active = friends.filter(present);
  const online = active.filter(matches);
  const offline = tab === 'all' ? friends.filter((f) => !present(f) && matches(f)) : [];
  const incoming = tab === 'all' ? lists?.incoming.filter(matches) ?? [] : [];
  const outgoing = tab === 'all' ? lists?.outgoing.filter(matches) ?? [] : [];
  const requests = incoming.length + outgoing.length;
  const nobody = lists && !friends.length && !lists.incoming.length && !lists.outgoing.length;
  const nothingShown = !requests && !online.length && !offline.length;

  const showAdd = () => {
    setPanel('add');
    requestAnimationFrame(() => username.current?.focus());
  };
  const reset = () => {
    setQuery('');
    setTab('all');
  };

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
        <EmptyState
          icon={Icons.User}
          title={tr('friends.none_yet', 'No friends yet')}
          action={
            <Button size="400" variant="Primary" fill="Solid" radii="300" onClick={showAdd}>
              <Text size="B400">{tr('friends.add_friend', 'Add friend')}</Text>
            </Button>
          }
        >
          {tr('friends.none_yet_line', 'Add someone by their username to see them here.')}
        </EmptyState>
      );
    }
    if (nothingShown) {
      const searching = !!query.trim();
      return (
        <EmptyState
          icon={searching ? Icons.Search : Icons.User}
          title={
            searching
              ? tr('friends.no_match', 'Nobody found')
              : tr('friends.none_online', 'No friends online')
          }
          action={
            <Button variant="Secondary" fill="Soft" outlined size="400" radii="300" onClick={reset}>
              <Text size="B400">{tr('friends.show_all', 'Show all friends')}</Text>
            </Button>
          }
        >
          {searching
            ? tr('friends.no_match_line', 'No friend matches “{{query}}”.', { query: query.trim() })
            : tr('friends.none_online_line', 'Friends who are online show up here.')}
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
        {offline.length > 0 && (
          <ListSection label={tr('friends.offline_n', 'Offline · {{n}}', { n: offline.length })}>
            <ListPanel>
              {offline.map((f) => (
                <FriendRow key={f.userId} userId={f.userId} />
              ))}
            </ListPanel>
          </ListSection>
        )}
      </>
    );
  };

  return (
    <Page>
      {/* On mobile the sidebar (and its FriendsTab poller) is hidden on this route. */}
      {screenSize === ScreenSize.Mobile && <FriendsPoller />}
      <Box grow="Yes">
        <Scroll hideTrack visibility="Hover">
          <div className={css.Content}>
            <PageHeader
              className={css.Header}
              title={tr('friends.title', 'Friends')}
              onBack={() => navigate(getHomePath())}
              tabs={
                <PageTabs label={tr('friends.title', 'Friends')}>
                  <PageTab
                    count={friends.length}
                    selected={tab === 'all'}
                    onClick={() => setTab('all')}
                  >
                    {tr('friends.tab.all', 'All')}
                  </PageTab>
                  <PageTab
                    count={active.length}
                    selected={tab === 'online'}
                    onClick={() => setTab('online')}
                  >
                    {tr('friends.tab.online', 'Online')}
                  </PageTab>
                </PageTabs>
              }
              action={
                <Input
                  className={css.Search}
                  type="search"
                  size="400"
                  radii="300"
                  variant="SurfaceVariant"
                  value={query}
                  onChange={(evt) => {
                    setQuery(evt.currentTarget.value);
                    setPanel(undefined);
                  }}
                  placeholder={tr('friends.search', 'Search friends')}
                  aria-label={tr('friends.search', 'Search friends')}
                  before={<Search size={18} aria-hidden />}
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
              <aside className={css.Aside}>
                <div className={css.Shortcuts}>
                  <Button
                    size="400"
                    radii="300"
                    variant="Primary"
                    fill="Solid"
                    before={
                      panel === 'add' ? (
                        <ChevronUp size={17} aria-hidden />
                      ) : (
                        <UserPlus size={17} aria-hidden />
                      )
                    }
                    aria-controls="friend-add"
                    aria-expanded={panel === 'add'}
                    onClick={() => (panel === 'add' ? setPanel(undefined) : showAdd())}
                  >
                    <Text size="B400">{tr('friends.add_short', 'Add')}</Text>
                  </Button>
                  <Button
                    size="400"
                    radii="300"
                    variant="Secondary"
                    fill="Soft"
                    outlined
                    before={
                      panel === 'invite' ? (
                        <ChevronUp size={17} aria-hidden />
                      ) : (
                        <Link2 size={17} aria-hidden />
                      )
                    }
                    aria-controls="friend-invite"
                    aria-expanded={panel === 'invite'}
                    onClick={() => setPanel(panel === 'invite' ? undefined : 'invite')}
                  >
                    <Text size="B400">{tr('friends.invite_short', 'Invite')}</Text>
                  </Button>
                </div>
                <div id="friend-add" className={css.Panel} data-open={panel === 'add'}>
                  <AddFriend inputRef={username} />
                </div>
                <div id="friend-invite" className={css.Panel} data-open={panel === 'invite'}>
                  <InviteLink />
                </div>
              </aside>
              <div className={css.List}>{renderList()}</div>
            </div>
          </div>
        </Scroll>
      </Box>
    </Page>
  );
}
