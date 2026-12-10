import React, { ReactNode, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Box, Button, Icon, Icons, Scroll, Spinner, Text, color, config } from 'folds';
import { Page, PageContent, PageContentCenter } from '../../components/page';
import { useMatrixClient } from '../../hooks/useMatrixClient';
import { ScreenSize, useScreenSizeContext } from '../../hooks/useScreenSize';
import { getHomePath } from '../../pages/pathUtils';
import { isOnline, sortFriends } from './presence';
import { useFriends } from './useFriends';
import { friendDisplayName } from './userDisplay';
import { FriendRow } from './FriendRow';
import { PendingRow } from './PendingRow';
import { AddFriend } from './AddFriend';
import { EmptyState } from '../forge-theme/EmptyState';
import { PageHeader, PageTab, PageTabs } from '../forge-theme/PageHeader';
import { FriendsPoller } from './FriendsPoller';
import { InviteLink } from '../invites/InviteLink';
import { tr } from '../translation/tr';

type Tab = 'online' | 'all' | 'pending' | 'add';

export function FriendsPage() {
  const mx = useMatrixClient();
  const navigate = useNavigate();
  const screenSize = useScreenSizeContext();
  const { lists, error } = useFriends();
  const [tab, setTab] = useState<Tab>();

  const incomingCount = lists?.incoming.length ?? 0;

  // Pick the default tab once the first lists are available; after that the user's choice sticks.
  useEffect(() => {
    if (tab === undefined && lists) setTab(incomingCount > 0 ? 'pending' : 'online');
  }, [tab, lists, incomingCount]);

  const activeTab: Tab = tab ?? 'online';

  const sortedFriends = lists
    ? sortFriends(
        lists.friends,
        (id) => mx.getUser(id)?.presence,
        (id) => friendDisplayName(mx, id)
      )
    : [];
  const onlineFriends = sortedFriends.filter((f) => isOnline(mx.getUser(f.userId)?.presence));

  const addFriendButton = (
    <Button size="300" variant="Primary" fill="Solid" radii="300" onClick={() => setTab('add')}>
      <Text size="B300">{tr('friends.add_friend', 'Add friend')}</Text>
    </Button>
  );

  const renderFriends = (friends: { userId: string }[], empty: ReactNode) =>
    friends.length === 0 ? (
      empty
    ) : (
      <Box direction="Column" gap="100">
        {friends.map((f) => (
          <FriendRow key={f.userId} userId={f.userId} />
        ))}
      </Box>
    );

  const renderPending = () => {
    if (!lists) return null;
    if (lists.incoming.length === 0 && lists.outgoing.length === 0) {
      return (
        <EmptyState icon={Icons.UserPlus} title={tr('friends.no_pending', 'No pending requests')}>
          {tr('friends.no_pending_line', 'Friend requests you get or send show up here.')}
        </EmptyState>
      );
    }
    return (
      <Box direction="Column" gap="400">
        {lists.incoming.length > 0 && (
          <Box direction="Column" gap="100">
            <Text size="L400">
              {tr('friends.incoming_n', 'Incoming ({{n}})', { n: lists.incoming.length })}
            </Text>
            {lists.incoming.map((r) => (
              <PendingRow key={r.userId} userId={r.userId} direction="incoming" />
            ))}
          </Box>
        )}
        {lists.outgoing.length > 0 && (
          <Box direction="Column" gap="100">
            <Text size="L400">
              {tr('friends.outgoing_n', 'Outgoing ({{n}})', { n: lists.outgoing.length })}
            </Text>
            {lists.outgoing.map((r) => (
              <PendingRow key={r.userId} userId={r.userId} direction="outgoing" />
            ))}
          </Box>
        )}
      </Box>
    );
  };

  const renderTab = (): ReactNode => {
    if (activeTab === 'add') {
      return (
        <Box direction="Column" gap="700">
          <AddFriend />
          <InviteLink />
        </Box>
      );
    }
    if (!lists) {
      return error ? null : (
        <Box justifyContent="Center" style={{ padding: config.space.S700 }}>
          <Spinner variant="Secondary" />
        </Box>
      );
    }
    if (activeTab === 'online')
      return renderFriends(
        onlineFriends,
        <EmptyState icon={Icons.User} title={tr('friends.none_online', 'No friends online')}>
          {tr('friends.none_online_line', 'Friends who are online show up here.')}
        </EmptyState>
      );
    if (activeTab === 'all')
      return renderFriends(
        sortedFriends,
        <EmptyState
          icon={Icons.User}
          title={tr('friends.none_yet', 'No friends yet')}
          action={addFriendButton}
        >
          {tr('friends.none_yet_line', 'Add someone by their username to see them here.')}
        </EmptyState>
      );
    return renderPending();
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
                      <PageTab selected={activeTab === 'online'} onClick={() => setTab('online')}>
                        {tr('friends.tab.online', 'Online')}
                      </PageTab>
                      <PageTab selected={activeTab === 'all'} onClick={() => setTab('all')}>
                        {tr('friends.tab.all', 'All')}
                      </PageTab>
                      <PageTab
                        selected={activeTab === 'pending'}
                        onClick={() => setTab('pending')}
                        count={incomingCount}
                      >
                        {tr('friends.tab.pending', 'Pending')}
                      </PageTab>
                    </PageTabs>
                  }
                  action={activeTab !== 'add' && addFriendButton}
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
                {renderTab()}
              </Box>
            </PageContentCenter>
          </PageContent>
        </Scroll>
      </Box>
    </Page>
  );
}
