import { EncryptionStep } from '../encryption-setup/encryptionStep';

export type WelcomeItem = 'guest' | 'protect' | 'verify' | 'language';

// The lines of the welcome card on Visão geral, in order. Each one disappears once it no
// longer applies, so the card shrinks to what's left to do.
export const welcomeItems = ({
  encryptionStep,
  guest = false,
}: {
  encryptionStep: EncryptionStep;
  guest?: boolean;
}): WelcomeItem[] => {
  const items: WelcomeItem[] = [];
  // A guest makes a password first; a recovery key only helps on another device.
  if (guest) items.push('guest');
  if (encryptionStep === 'create' && !guest) items.push('protect');
  if (encryptionStep === 'unlock') items.push('verify');
  items.push('language');
  return items;
};
