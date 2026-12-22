import React from 'react';
import { Button, Text } from 'folds';
import { LogOut } from 'lucide-react';
import { ContactInformation } from './ContactInfo';
import { Password } from './Password';
import { Profile } from './Profile';
import { SettingTile } from '../../../components/setting-tile';
import { GuestTile } from '../../guest/GuestPassword';
import { useGuest } from '../../guest/useGuest';
import { tr } from '../../translation/tr';
import { ProfileDraft } from '../../profile-description/useProfileDraft';
import { SettingsRow, SettingsSection } from '../SettingsSection';

type AccountProps = {
  draft: ProfileDraft;
  onLogout: () => void;
};
export function Account({ onLogout, draft }: AccountProps) {
  const guest = useGuest();
  return (
    <>
      <Profile draft={draft} />
      <SettingsSection title={tr('account_settings.access', 'Sign-in')}>
        <ContactInformation />
        {guest ? (
          <SettingsRow keywords={tr('settings.section.password', 'Password')}>
            <GuestTile title={tr('guest.tile.title', 'You are a guest')} />
          </SettingsRow>
        ) : (
          <Password />
        )}
      </SettingsSection>
      <SettingsSection>
        <SettingsRow>
          <SettingTile
            title={tr('account_settings.logout', 'Log out')}
            description={
              guest
                ? tr(
                    'guest.logout_hint',
                    'You can come back in this browser within 24 hours. Anywhere else, only with a password.'
                  )
                : tr('account_settings.logout_hint', 'You will need your password to come back.')
            }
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
