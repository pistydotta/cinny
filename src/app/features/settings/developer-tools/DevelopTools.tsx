import React, { useCallback, useState } from 'react';
import { Text, Switch, Button } from 'folds';
import { SettingTile } from '../../../components/setting-tile';
import { useSetting } from '../../../state/hooks/settings';
import { settingsAtom } from '../../../state/settings';
import { useMatrixClient } from '../../../hooks/useMatrixClient';
import {
  AccountDataEditor,
  AccountDataSubmitCallback,
} from '../../../components/AccountDataEditor';
import { copyToClipboard } from '../../../utils/dom';
import { AccountData } from './AccountData';
import { SettingsRow, SettingsSection } from '../SettingsSection';
import { SubView, useLeaveSearch } from '../../settings-shell';
import { HiddenEventsSetting } from '../general';
import { ClearCacheSetting } from '../about';
import { tr } from '../../translation/tr';

export function DeveloperTools() {
  const mx = useMatrixClient();
  const [developerTools, setDeveloperTools] = useSetting(settingsAtom, 'developerTools');
  const [expand, setExpend] = useState(false);
  const [accountDataType, setAccountDataType] = useState<string | null>();
  const leaveSearch = useLeaveSearch();

  const submitAccountData: AccountDataSubmitCallback = useCallback(
    async (type, content) => {
      await mx.setAccountData(type, content);
    },
    [mx]
  );

  return (
    <>
      <SettingsSection title={tr('settings.tab.advanced', 'Advanced')}>
        <HiddenEventsSetting />
        <ClearCacheSetting />
        <SettingsRow>
          <SettingTile
            title={tr('settings.developer_tools', 'Developer tools')}
            description={tr(
              'settings.developer_tools_hint',
              'Shows technical details here and in messages, for people working on the code.'
            )}
            after={
              <Switch
                variant="Primary"
                aria-label={tr('settings.developer_tools', 'Developer tools')}
                value={developerTools}
                onChange={setDeveloperTools}
              />
            }
          />
        </SettingsRow>
        {developerTools && (
          <SettingsRow>
            <SettingTile
              title={tr('settings.access_token', 'Access token')}
              description={tr(
                'settings.access_token_hint',
                'Whoever has it can use your account. Never send it to anyone.'
              )}
              after={
                <Button
                  onClick={() => copyToClipboard(mx.getAccessToken() ?? '<NO_ACCESS_TOKEN_FOUND>')}
                  variant="Secondary"
                  fill="Soft"
                  size="300"
                  radii="300"
                  outlined
                >
                  <Text size="B300">{tr('account_settings.copy', 'Copy')}</Text>
                </Button>
              }
            />
          </SettingsRow>
        )}
        {developerTools && (
          <AccountData
            expand={expand}
            onExpandToggle={setExpend}
            onSelect={(type) => {
              leaveSearch();
              setAccountDataType(type);
            }}
          />
        )}
      </SettingsSection>
      {accountDataType !== undefined && (
        <SubView>
          <AccountDataEditor
            type={accountDataType ?? undefined}
            content={accountDataType ? mx.getAccountData(accountDataType)?.getContent() : undefined}
            submitChange={submitAccountData}
            requestClose={() => setAccountDataType(undefined)}
          />
        </SubView>
      )}
    </>
  );
}
