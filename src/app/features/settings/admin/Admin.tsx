import React from 'react';
import { Box, Icon, IconButton, Icons, Scroll, Text } from 'folds';
import { Page, PageContent, PageHeader } from '../../../components/page';
import { UsersList } from './UsersList';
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
            <Box direction="Column" gap="700">
              <UsersList role={role} />
              <FeedbackList />
              {role.superadmin && <Webhooks />}
              {role.superadmin && <PokerCoach />}
            </Box>
          </PageContent>
        </Scroll>
      </Box>
    </Page>
  );
}
