import React, { useState } from 'react';
import { Segmented } from '../../forge-theme/Segmented';
import * as css from './accounts.css';
import { UsersList } from './UsersList';
import { Servers } from './Servers';
import { FeedbackList } from './FeedbackList';
import { Webhooks } from './Webhooks';
import { PokerCoach } from './PokerCoach';
import { AdminRole } from '../../admin/adminApi';
import { tr } from '../../translation/tr';

type AdminProps = {
  role: AdminRole;
};
export function Admin({ role }: AdminProps) {
  const [section, setSection] = useState('accounts');
  const options = [
    { value: 'accounts', name: tr('settings.section.accounts', 'Accounts') },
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
      {role.superadmin && section === 'servers' && <Servers />}
      {section === 'feedback' && <FeedbackList />}
      {role.superadmin && section === 'webhooks' && <Webhooks />}
      {role.superadmin && section === 'coach' && <PokerCoach />}
    </div>
  );
}
