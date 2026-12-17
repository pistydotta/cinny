import React, { useCallback, useEffect } from 'react';
import { Spinner } from 'folds';
import { Mail } from 'lucide-react';
import * as css from './account.css';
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

  return (
    <div className={css.AccessRow} data-settings-row="email">
      <Mail className={css.Symbol} aria-hidden strokeWidth={1.6} />
      <div className={css.Detail}>
        <h3>{tr('account_settings.email', 'Email')}</h3>
        <div>
          {threePIdsState.status === AsyncStatus.Error &&
            tr('notification_settings.email_error', 'Unexpected error')}
          {!emailIds && threePIdsState.status !== AsyncStatus.Error && <Spinner size="200" />}
          {emailIds &&
            (emailIds.map((email) => email.address).join(', ') ||
              tr('account_settings.no_email', 'No email added'))}
        </div>
      </div>
    </div>
  );
}
