import React, { useState } from 'react';
import { Overlay, OverlayBackdrop, OverlayCenter } from 'folds';
import FocusTrap from 'focus-trap-react';
import {
  Bell,
  CircleHelp,
  EyeOff,
  MessageSquare,
  Mic,
  MonitorSmartphone,
  Palette,
  Shield,
  User,
  Wrench,
} from 'lucide-react';
import { AppearanceSettings, ChatSettings } from './general';
import { Account } from './account';
import { Devices } from './devices';
import { Notifications } from './notifications';
import { Privacy } from './privacy';
import { DeveloperTools } from './developer-tools';
import { About } from './about';
import { Admin } from './admin';
import { VoiceSettingsRows } from '../call-audio-settings';
import { tr } from '../translation/tr';
import { useAdminRole } from '../admin/useAdminApi';
import { stopPropagation } from '../../utils/keyboard';
import { LogoutDialog } from '../../components/LogoutDialog';
import { useMatrixClient } from '../../hooks/useMatrixClient';
import { useProfileDraft } from '../profile-description/useProfileDraft';
import { SaveBar, SettingsSectionItem, SettingsShell } from '../settings-shell';

export enum SettingsPages {
  AccountPage,
  DevicesPage,
  PrivacyPage,
  AppearancePage,
  ChatsPage,
  NotificationPage,
  VoicePage,
  AdminPage,
  AdvancedPage,
  AboutPage,
}

type SettingsProps = {
  initialPage?: SettingsPages;
  // Where the Admin page starts.
  adminSection?: string;
  requestClose: () => void;
};
export function Settings({ initialPage, adminSection, requestClose }: SettingsProps) {
  const [page, setPage] = useState<SettingsPages | undefined>(initialPage);
  const [logout, setLogout] = useState(false);
  // A visit to another section shouldn't discard a half-written profile.
  const mx = useMatrixClient();
  const draft = useProfileDraft(mx.getSafeUserId());
  const adminRole = useAdminRole();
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
      page: SettingsPages.DevicesPage,
      name: tr('settings.tab.devices', 'Devices & keys'),
      icon: MonitorSmartphone,
      group: 0,
      element: <Devices onLogout={askLogout} />,
    },
    {
      page: SettingsPages.PrivacyPage,
      name: tr('settings.tab.privacy', 'Privacy'),
      icon: EyeOff,
      group: 0,
      element: <Privacy />,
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
    ...(adminRole.admin
      ? [
          {
            page: SettingsPages.AdminPage,
            name: tr('settings.tab.admin', 'Admin'),
            icon: Shield,
            group: 2,
            searchable: false,
            element: <Admin role={adminRole} initialSection={adminSection} />,
          },
        ]
      : []),
    {
      page: SettingsPages.AdvancedPage,
      name: tr('settings.tab.advanced', 'Advanced'),
      icon: Wrench,
      group: 2,
      element: <DeveloperTools />,
    },
    {
      page: SettingsPages.AboutPage,
      name: tr('settings.tab.help_about', 'Help & about'),
      icon: CircleHelp,
      group: 2,
      element: <About />,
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
