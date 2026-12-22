import React, { useState } from 'react';
import { Box, Icon, IconButton, Icons, Scroll, Text } from 'folds';
import { Segmented } from '../../forge-theme/Segmented';
import * as css from './accounts.css';
import { Page, PageContent, PageHeader } from '../../../components/page';
import { UsersList } from './UsersList';
import { Servers } from './Servers';
import { FeedbackList } from './FeedbackList';
import { Webhooks } from './Webhooks';
import { PokerCoach } from './PokerCoach';
import { AdminRole } from '../../admin/adminApi';
import { tr } from '../../translation/tr';

type AdminProps = {
  requestClose: () => void;
  role: AdminRole;
};
export function Admin({ requestClose, role }: AdminProps) {
  const [section, setSection] = useState('accounts');
  const options = [
    { value: 'accounts', name: tr('settings.section.accounts', 'Accounts') },
    ...(role.superadmin ? [{ value: 'servers', name: tr('servers.title', 'Servers') }] : []),
    { value: 'feedback', name: tr('admin.feedback', 'Feedback') },
    ...(role.superadmin
      ? [
          { value: 'webhooks', name: tr('webhooks.title', 'Webhooks') },
          { value: 'coach', name: tr('poker_coach.title', 'Poker coach') },
        ]
      : []),
  ];
  return (
    <Page>
      <PageHeader outlined={false}>
        <Box grow="Yes" gap="200">
          <Box grow="Yes" alignItems="Center" gap="200">
            <Text size="H3" truncate>
              {tr('settings.tab.admin', 'Admin')}
            </Text>
            {role.superadmin && (
              <Text size="T200" priority="300">
                {tr('admin.role.superadmin', 'Superadmin')}
              </Text>
            )}
          </Box>
          <Box shrink="No">
            <IconButton
              onClick={requestClose}
              variant="Surface"
              aria-label={tr('common.close', 'Close')}
            >
              <Icon src={Icons.Cross} />
            </IconButton>
          </Box>
        </Box>
      </PageHeader>
      <Box grow="Yes">
        <Scroll hideTrack visibility="Hover">
          <PageContent>
            <div className={css.Layout}>
              <div className={css.Sections}>
                <Segmented
                  label={tr('settings.tab.admin', 'Admin')}
                  options={options}
                  value={section}
                  onChange={setSection}
                />
              </div>
              {section === 'accounts' && <UsersList role={role} />}
              {role.superadmin && section === 'servers' && <Servers />}
              {section === 'feedback' && <FeedbackList />}
              {role.superadmin && section === 'webhooks' && <Webhooks />}
              {role.superadmin && section === 'coach' && <PokerCoach />}
            </div>
          </PageContent>
        </Scroll>
      </Box>
    </Page>
  );
}
