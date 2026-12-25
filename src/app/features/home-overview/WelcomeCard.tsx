import React, { useState } from 'react';
import { Button, Text } from 'folds';
import { SettingTile } from '../../components/setting-tile';
import { useMatrixClient } from '../../hooks/useMatrixClient';
import { useUserProfile } from '../../hooks/useUserProfile';
import { getMxIdLocalPart } from '../../utils/matrix';
import { EncryptionFlow, useEncryptionStep } from '../encryption-setup/EncryptionSetup';
import { GuestTile } from '../guest/GuestPassword';
import { useGuest } from '../guest/useGuest';
import { tr } from '../translation/tr';
import { WelcomeItem, welcomeItems } from './welcomeItems';
import { CardList, ItemTitle } from './CardList';
import { ListSection } from '../forge-theme/ListPanel';

function WelcomeRow({ item, onEncryption }: { item: WelcomeItem; onEncryption: () => void }) {
  if (item === 'guest') {
    return <GuestTile title={<ItemTitle>{tr('guest.tile.title', 'You are a guest')}</ItemTitle>} />;
  }

  if (item === 'protect' || item === 'verify') {
    const protect = item === 'protect';
    return (
      <SettingTile
        title={
          <ItemTitle>
            {protect
              ? tr('encryption.protect_title', 'Protect your messages')
              : tr('encryption.verify_title', 'Verify this device')}
          </ItemTitle>
        }
        description={
          protect
            ? tr(
                'encryption.banner_create',
                'Create a recovery key to read your messages on other devices.'
              )
            : tr('encryption.banner_unlock', "This device can't read your encrypted messages yet.")
        }
        after={
          <Button size="300" radii="300" variant="Primary" onClick={onEncryption}>
            <Text size="B300">
              {protect ? tr('encryption.set_up', 'Set up') : tr('encryption.verify', 'Verify')}
            </Text>
          </Button>
        }
      />
    );
  }

  return (
    <SettingTile
      title={<ItemTitle>{tr('settings.language', 'Language')}</ItemTitle>}
      description={tr(
        'welcome.language_body',
        'To change it, open Settings (your avatar, bottom left) > Appearance > Language.'
      )}
    />
  );
}

// "Olá, Alex!": the page's title on Visão geral.
export const useGreeting = (): string => {
  const mx = useMatrixClient();
  const userId = mx.getSafeUserId();
  const { displayName } = useUserProfile(userId);
  const name = displayName || getMxIdLocalPart(userId) || userId;
  return tr('welcome.greeting', 'Hi, {{name}}!', { name });
};

// What's left to set up, on Visão geral. It replaces the dialogs that used to open on their own
// when someone logged in.
export function WelcomeCard() {
  const encryptionStep = useEncryptionStep();
  const [encryptionOpen, setEncryptionOpen] = useState(false);
  const guest = !!useGuest();
  const items = welcomeItems({ encryptionStep, guest });

  return (
    <ListSection label={tr('welcome.to_set_up', 'To set up')}>
      <CardList>
        {items.map((item) => (
          <WelcomeRow key={item} item={item} onEncryption={() => setEncryptionOpen(true)} />
        ))}
      </CardList>
      {encryptionOpen && (
        <EncryptionFlow step={encryptionStep} onClose={() => setEncryptionOpen(false)} />
      )}
    </ListSection>
  );
}
