import React from 'react';
import { PageTab, PageTabs } from '../../forge-theme/PageHeader';
import { UsersList } from './UsersList';
import { Servers } from './Servers';
import { FeedbackList } from './FeedbackList';
import { Webhooks } from './Webhooks';
import { PokerCoach } from './PokerCoach';
import { GuestsAdmin } from '../../guest/GuestsAdmin';
import { GuestAdmin } from '../../guest/useGuestAdmin';
import { AdminRole } from '../../admin/adminApi';
import { tr } from '../../translation/tr';
import * as css from './accounts.css';

export type AdminSection = 'accounts' | 'guests' | 'servers' | 'feedback' | 'webhooks' | 'coach';

type Tab = { value: AdminSection; name: string; count?: number };

export const adminTabs = (role: AdminRole, waiting: number): Tab[] => [
  { value: 'accounts', name: tr('settings.section.accounts', 'Accounts') },
  { value: 'guests', name: tr('guest.admin.guests', 'Guests'), count: waiting },
  ...(role.superadmin ? [{ value: 'servers' as const, name: tr('servers.title', 'Servers') }] : []),
  { value: 'feedback', name: tr('admin.feedback', 'Feedback') },
  ...(role.superadmin
    ? [
        { value: 'webhooks' as const, name: tr('webhooks.title', 'Webhooks') },
        { value: 'coach' as const, name: tr('poker_coach.title', 'Poker coach') },
      ]
    : []),
];

// The page's tabs, for the PageHeader's toolbar.
export function AdminTabs({
  tabs,
  section,
  onSection,
}: {
  tabs: Tab[];
  section: AdminSection;
  onSection: (section: AdminSection) => void;
}) {
  return (
    <PageTabs label={tr('settings.tab.admin', 'Admin')}>
      {tabs.map((tab) => (
        <PageTab
          key={tab.value}
          selected={tab.value === section}
          count={tab.count}
          onClick={() => onSection(tab.value)}
        >
          {tab.name}
        </PageTab>
      ))}
    </PageTabs>
  );
}

// The open section of Admin, under the page's header.
export function Admin({
  role,
  section,
  guests,
}: {
  role: AdminRole;
  section: AdminSection;
  guests: GuestAdmin;
}) {
  return (
    <div className={css.Layout}>
      {section === 'accounts' && <UsersList role={role} />}
      {section === 'guests' && <GuestsAdmin state={guests} />}
      {role.superadmin && section === 'servers' && <Servers />}
      {section === 'feedback' && <FeedbackList />}
      {role.superadmin && section === 'webhooks' && <Webhooks />}
      {role.superadmin && section === 'coach' && <PokerCoach />}
    </div>
  );
}
