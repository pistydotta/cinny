import React, { ReactElement } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAtomValue } from 'jotai';
import { Shield } from 'lucide-react';
import {
  SidebarAvatar,
  SidebarItem,
  SidebarItemBadge,
  SidebarItemTooltip,
} from '../../../components/sidebar';
import { UnreadBadge } from '../../../components/unread-badge';
import { useAdminSelected } from '../../../hooks/router/useAdminSelected';
import { useAdminRole } from '../../../features/admin/useAdminApi';
import { pendingGuestCountAtom } from '../../../features/guest/guestAlerts';
import { getAdminPath } from '../../pathUtils';
import { tr } from '../../../features/translation/tr';

// Same narrowing as GamesTab: upstream's tooltip returns ReactNode, rejected as a JSX component.
const AdminTooltip = SidebarItemTooltip as (
  props: Parameters<typeof SidebarItemTooltip>[0]
) => ReactElement | null;

// blazeroom: Admin is its own page, for admins only, with the people waiting to enter as a badge.
export function AdminTab() {
  const navigate = useNavigate();
  const role = useAdminRole();
  const selected = useAdminSelected();
  const waiting = useAtomValue(pendingGuestCountAtom);
  if (!role.admin) return null;

  return (
    <SidebarItem active={selected}>
      <AdminTooltip tooltip={tr('settings.tab.admin', 'Admin')}>
        {(triggerRef) => (
          <SidebarAvatar
            as="button"
            ref={triggerRef}
            outlined
            aria-label={tr('settings.tab.admin', 'Admin')}
            onClick={() => navigate(getAdminPath())}
          >
            <Shield size={20} strokeWidth={selected ? 2.5 : 2} aria-hidden />
          </SidebarAvatar>
        )}
      </AdminTooltip>
      {waiting > 0 && (
        <SidebarItemBadge hasCount>
          <UnreadBadge highlight count={waiting} />
        </SidebarItemBadge>
      )}
    </SidebarItem>
  );
}
