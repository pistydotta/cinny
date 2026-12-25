import React, { useState } from 'react';
import { Overlay, OverlayBackdrop, OverlayCenter } from 'folds';
import FocusTrap from 'focus-trap-react';
import { Bell, CircleHelp, MessageSquare, Mic, Palette, ShieldCheck, User } from 'lucide-react';
import { AppearanceSettings, ChatSettings } from './general';
import { Account } from './account';
import { Devices } from './devices';
import { Notifications } from './notifications';
import { Privacy } from './privacy';
import { DeveloperTools } from './developer-tools';
import { About, AboutFooter } from './about';
import { VoiceSettingsRows } from '../call-audio-settings';
import { tr } from '../translation/tr';
import { stopPropagation } from '../../utils/keyboard';
import { LogoutDialog } from '../../components/LogoutDialog';
import { useMatrixClient } from '../../hooks/useMatrixClient';
import { useProfileDraft } from '../profile-description/useProfileDraft';
import { SaveBar, SettingsSectionItem, SettingsShell } from '../settings-shell';

// Personal settings only: Admin is a page of its own (/admin/). Security holds what used to be
// Devices and Privacy; Help holds what used to be Advanced.
export enum SettingsPages {
  AccountPage,
  SecurityPage,
  AppearancePage,
  ChatsPage,
  NotificationPage,
  VoicePage,
  AboutPage,
}

type SettingsProps = {
  initialPage?: SettingsPages;
  requestClose: () => void;
};
export function Settings({ initialPage, requestClose }: SettingsProps) {
  const [page, setPage] = useState<SettingsPages | undefined>(initialPage);
  const [logout, setLogout] = useState(false);
  // A visit to another section shouldn't discard a half-written profile.
  const mx = useMatrixClient();
  const draft = useProfileDraft(mx.getSafeUserId());
  const askLogout = () => setLogout(true);

  const sections: SettingsSectionItem<SettingsPages>[] = [
    {
      page: SettingsPages.AccountPage,
      name: tr('settings.tab.account', 'Account'),
      icon: User,
      group: 0,
      element: <Account onLogout={askLogout} draft={draft} />,
    },
    {
      page: SettingsPages.SecurityPage,
      name: tr('settings.tab.security', 'Security'),
      icon: ShieldCheck,
      group: 0,
      element: (
        <>
          <Devices onLogout={askLogout} />
          <Privacy />
        </>
      ),
    },
    {
      page: SettingsPages.AppearancePage,
      name: tr('settings.tab.appearance', 'Appearance'),
      icon: Palette,
      group: 1,
      element: <AppearanceSettings />,
    },
    {
      page: SettingsPages.ChatsPage,
      name: tr('settings.tab.chats', 'Chats & emojis'),
      icon: MessageSquare,
      group: 1,
      element: <ChatSettings />,
    },
    {
      page: SettingsPages.NotificationPage,
      name: tr('settings.tab.notifications', 'Notifications'),
      icon: Bell,
      group: 1,
      element: <Notifications />,
    },
    {
      page: SettingsPages.VoicePage,
      name: tr('settings.tab.voice', 'Voice & video'),
      icon: Mic,
      group: 1,
      element: <VoiceSettingsRows />,
    },
    {
      page: SettingsPages.AboutPage,
      name: tr('settings.tab.help_about', 'Help & about'),
      icon: CircleHelp,
      group: 2,
      element: (
        <>
          <About />
          <DeveloperTools />
          <AboutFooter />
        </>
      ),
    },
  ];

  return (
    <SettingsShell
      sections={sections}
      active={page}
      onSelect={setPage}
      onLogout={askLogout}
      requestClose={requestClose}
      footer={
        draft.changed && (
          <SaveBar
            saving={draft.saving}
            failed={draft.failed}
            canSave={draft.canSave}
            onSave={draft.save}
            onUndo={draft.undo}
          />
        )
      }
    >
      {logout && (
        <Overlay open backdrop={<OverlayBackdrop />}>
          <OverlayCenter>
            <FocusTrap
              focusTrapOptions={{
                onDeactivate: () => setLogout(false),
                clickOutsideDeactivates: true,
                escapeDeactivates: stopPropagation,
              }}
            >
              <LogoutDialog handleClose={() => setLogout(false)} />
            </FocusTrap>
          </OverlayCenter>
        </Overlay>
      )}
    </SettingsShell>
  );
}
