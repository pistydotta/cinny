import React, { useCallback, useEffect } from 'react';
import { Spinner } from 'folds';
import { SettingTile } from '../../../components/setting-tile';
import { SettingsRow } from '../SettingsSection';
import { useMatrixClient } from '../../../hooks/useMatrixClient';
import { AsyncStatus, useAsyncCallback } from '../../../hooks/useAsyncCallback';
import { tr } from '../../translation/tr';

export function ContactInformation() {
  const mx = useMatrixClient();
  const [threePIdsState, loadThreePIds] = useAsyncCallback<
    { threepids: { medium: string; address: string }[] },
    unknown,
    []
  >(useCallback(() => mx.getThreePids(), [mx]));
  const threePIds =
    threePIdsState.status === AsyncStatus.Success ? threePIdsState.data.threepids : undefined;

  const emailIds = threePIds?.filter((id) => id.medium === 'email');

  useEffect(() => {
    loadThreePIds();
  }, [loadThreePIds]);

  // This server can't add an email (no mail is set up), so the row would only say "none".
  if (threePIdsState.status === AsyncStatus.Success && emailIds?.length === 0) return null;

  return (
    <SettingsRow>
      <SettingTile
        title={tr('account_settings.email', 'Email')}
        description={
          <>
            {threePIdsState.status === AsyncStatus.Error &&
              tr('notification_settings.email_error', 'Something went wrong.')}
            {!emailIds && threePIdsState.status !== AsyncStatus.Error && <Spinner size="200" />}
            {emailIds &&
              (emailIds.map((email) => email.address).join(', ') ||
                tr('account_settings.no_email', 'No email added'))}
          </>
        }
      />
    </SettingsRow>
  );
}
