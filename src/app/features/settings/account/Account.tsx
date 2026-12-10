import React from 'react';
import { Box, Text, IconButton, Icon, Icons, Scroll } from 'folds';
import { Page, PageContent, PageHeader } from '../../../components/page';
import { MatrixId } from './MatrixId';
import { Password } from './Password';
import { Profile } from './Profile';
import { ContactInformation } from './ContactInfo';
import { tr } from '../../translation/tr';
import { useMatrixClient } from '../../../hooks/useMatrixClient';
import { useProfileDraft } from '../../profile-description/useProfileDraft';
import { SaveBar } from '../../settings-shell';

type AccountProps = {
  requestClose: () => void;
};
export function Account({ requestClose }: AccountProps) {
  const mx = useMatrixClient();
  const draft = useProfileDraft(mx.getUserId()!);
  return (
    <Page>
      <PageHeader outlined={false}>
        <Box grow="Yes" gap="200">
          <Box grow="Yes" alignItems="Center" gap="200">
            <Text size="H3" truncate>
              {tr('settings.tab.account', 'Account')}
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
            <Box direction="Column" gap="700">
              <Profile draft={draft} />
              <MatrixId />
              <Password />
              <ContactInformation />
            </Box>
          </PageContent>
        </Scroll>
      </Box>
      {draft.changed && (
        <SaveBar
          saving={draft.saving}
          failed={draft.failed}
          canSave={draft.canSave}
          onSave={draft.save}
          onUndo={draft.undo}
        />
      )}
    </Page>
  );
}
