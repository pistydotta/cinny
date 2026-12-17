import React from 'react';
import { Box, Text, IconButton, Icon, Icons, Scroll } from 'folds';
import { tr } from '../../translation/tr';
import { Page, PageContent, PageHeader } from '../../../components/page';
import { SystemNotification } from './SystemNotification';
import { AllMessagesNotifications } from './AllMessages';
import { SpecialMessagesNotifications } from './SpecialMessages';
import { KeywordMessagesNotifications } from './KeywordMessages';

import { SettingsColumn, SettingsColumns } from '../SettingsPage';

type NotificationsProps = {
  requestClose: () => void;
};
export function Notifications({ requestClose }: NotificationsProps) {
  return (
    <Page>
      <PageHeader outlined={false}>
        <Box grow="Yes" gap="200">
          <Box grow="Yes" alignItems="Center" gap="200">
            <Text size="H3" truncate>
              {tr('settings.tab.notifications', 'Notifications')}
            </Text>
          </Box>
          <Box shrink="No">
            <IconButton onClick={requestClose} variant="Surface">
              <Icon src={Icons.Cross} />
            </IconButton>
          </Box>
        </Box>
      </PageHeader>
      <Box grow="Yes">
        <Scroll hideTrack visibility="Hover">
          <PageContent>
            <SettingsColumns>
              <SettingsColumn>
                <SystemNotification />
                <KeywordMessagesNotifications />
              </SettingsColumn>
              <SettingsColumn>
                <AllMessagesNotifications />
                <SpecialMessagesNotifications />
              </SettingsColumn>
            </SettingsColumns>
          </PageContent>
        </Scroll>
      </Box>
    </Page>
  );
}
