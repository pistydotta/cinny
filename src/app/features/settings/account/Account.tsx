import React from 'react';
import { Button, Text } from 'folds';
import { LogOut } from 'lucide-react';
import { ContactInformation } from './ContactInfo';
import { Password } from './Password';
import { Profile } from './Profile';
import { SettingTile } from '../../../components/setting-tile';
import { tr } from '../../translation/tr';
import { ProfileDraft } from '../../profile-description/useProfileDraft';
import { SettingsRow, SettingsSection } from '../SettingsSection';

type AccountProps = {
  draft: ProfileDraft;
  onLogout: () => void;
};
export function Account({ onLogout, draft }: AccountProps) {
  return (
    <>
      <Profile draft={draft} />
      <SettingsSection title={tr('account_settings.access', 'Sign-in')}>
        <ContactInformation />
        <Password />
      </SettingsSection>
      <SettingsSection>
        <SettingsRow>
          <SettingTile
            title={tr('account_settings.logout', 'Log out')}
            description={tr(
              'account_settings.logout_hint',
              'You will need your password to come back.'
            )}
            after={
              <Button
                size="300"
                variant="Critical"
                fill="None"
                outlined
                radii="300"
                before={<LogOut size={16} aria-hidden />}
                onClick={onLogout}
              >
                <Text size="B300">{tr('account_settings.logout', 'Log out')}</Text>
              </Button>
            }
          />
        </SettingsRow>
      </SettingsSection>
    </>
  );
}
