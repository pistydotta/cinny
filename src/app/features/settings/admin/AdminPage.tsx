import React, { useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Scroll, Spinner } from 'folds';
import { Page, PageContent } from '../../../components/page';
import { PageHeader } from '../../forge-theme/PageHeader';
import { getAdminPath, getHomePath } from '../../../pages/pathUtils';
import { useAdminRole } from '../../admin/useAdminApi';
import { useGuestAdmin } from '../../guest/useGuestAdmin';
import { tr } from '../../translation/tr';
import { Admin, AdminSection, AdminTabs, adminTabs } from './Admin';
import { AdminActionSlot } from './AdminAction';
import { AdminRole } from '../../admin/adminApi';
import * as css from './accounts.css';

function AdminScreen({ role }: { role: AdminRole }) {
  const navigate = useNavigate();
  const { section: param } = useParams();
  const [actionSlot, setActionSlot] = useState<HTMLElement | null>(null);
  const guests = useGuestAdmin();
  const tabs = adminTabs(role, guests.info?.requests.length ?? 0);
  const section: AdminSection = tabs.find((tab) => tab.value === param)?.value ?? 'accounts';

  return (
    <Page>
      <Scroll hideTrack visibility="Hover">
        <PageContent className={css.AdminPage}>
          <PageHeader
            title={tr('settings.tab.admin', 'Admin')}
            onBack={() => navigate(getHomePath())}
            tabs={
              <AdminTabs
                tabs={tabs}
                section={section}
                onSection={(next) => navigate(getAdminPath(next), { replace: true })}
              />
            }
            action={<div ref={setActionSlot} className={css.ActionSlot} />}
          />
          <AdminActionSlot.Provider value={actionSlot}>
            <Admin role={role} section={section} guests={guests} />
          </AdminActionSlot.Provider>
        </PageContent>
      </Scroll>
    </Page>
  );
}

// Admin, a page of its own for the admins (it was a tab in Settings). Anyone else who opens the
// link sees nothing: the server decides who is an admin, and refuses everyone else anyway.
export function AdminPage() {
  const role = useAdminRole();
  if (!role.admin) {
    return (
      <Page>
        <PageContent className={css.AdminPage}>
          <Spinner variant="Secondary" />
        </PageContent>
      </Page>
    );
  }
  return <AdminScreen role={role} />;
}
