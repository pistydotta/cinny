import React, { useState } from 'react';
import { Segmented } from '../../forge-theme/Segmented';
import * as css from './accounts.css';
import { UsersList } from './UsersList';
import { Servers } from './Servers';
import { FeedbackList } from './FeedbackList';
import { Webhooks } from './Webhooks';
import { PokerCoach } from './PokerCoach';
import { GuestsAdmin } from '../../guest/GuestsAdmin';
import { useGuestAdmin } from '../../guest/useGuestAdmin';
import { AdminRole } from '../../admin/adminApi';
import { tr } from '../../translation/tr';

type AdminProps = {
  role: AdminRole;
  initialSection?: string;
};
export function Admin({ role, initialSection = 'accounts' }: AdminProps) {
  const [section, setSection] = useState(initialSection);
  const guests = useGuestAdmin();
  const waiting = guests.info?.requests.length ?? 0;
  const guestsName = tr('guest.admin.guests', 'Guests');
  const options = [
    { value: 'accounts', name: tr('settings.section.accounts', 'Accounts') },
    { value: 'guests', name: waiting ? `${guestsName} (${waiting})` : guestsName },
    ...(role.superadmin ? [{ value: 'servers', name: tr('servers.title', 'Servers') }] : []),
    { value: 'feedback', name: tr('admin.feedback', 'Feedback') },
    ...(role.superadmin
      ? [
          { value: 'webhooks', name: tr('webhooks.title', 'Webhooks') },
          { value: 'coach', name: tr('poker_coach.title', 'Poker coach') },
        ]
      : []),
  ];
  return (
    <div className={css.Layout}>
      <div className={css.Sections}>
        <Segmented
          label={tr('settings.tab.admin', 'Admin')}
          options={options}
          value={section}
          onChange={setSection}
        />
      </div>
      {section === 'accounts' && <UsersList role={role} />}
      {section === 'guests' && <GuestsAdmin state={guests} />}
      {role.superadmin && section === 'servers' && <Servers />}
      {section === 'feedback' && <FeedbackList />}
      {role.superadmin && section === 'webhooks' && <Webhooks />}
      {role.superadmin && section === 'coach' && <PokerCoach />}
    </div>
  );
}
