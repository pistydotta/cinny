import { ManagedUser } from '../../admin/adminApi';
import { tr } from '../../translation/tr';

// Why an account can only be looked at. The server decides (api/src/roles.js); this only
// explains its answer, in the same order of checks.
export const readOnlyReason = (user: ManagedUser, myUserId: string | null): string | undefined => {
  if (user.canEdit) return undefined;
  if (user.deactivated)
    return tr(
      'admin.readonly.deactivated',
      'This account is deactivated: nothing else can change.'
    );
  if (user.userId === myUserId)
    return tr('admin.readonly.self', 'This is you. Change your own account in Settings → Account.');
  switch (user.role) {
    case 'admin':
      return tr('admin.readonly.admin', 'Only superadmins can edit admins.');
    case 'superadmin':
      return tr(
        'admin.readonly.superadmin',
        'Superadmins are managed on the server (superadmin.sh).'
      );
    case 'bot':
      return tr('admin.readonly.bot', 'The invite bot is managed on the server (setup.sh).');
    default:
      return tr('admin.readonly.other', "You can't edit this account.");
  }
};

// The roles the role switch offers: an admin can be made a user and back, nothing else.
export const switchableRole = (user: ManagedUser): boolean =>
  user.canChangeRole && (user.role === 'user' || user.role === 'admin');

const sortName = (user: ManagedUser) => (user.displayName || user.userId).replace(/^@/, '');
const byName = (a: ManagedUser, b: ManagedUser) =>
  sortName(a).localeCompare(sortName(b), undefined, { sensitivity: 'base' });
// Newest first; accounts Synapse has no date for go last.
const newest =
  (date: (user: ManagedUser) => string | null | undefined) => (a: ManagedUser, b: ManagedUser) =>
    (Date.parse(date(b) ?? '') || 0) - (Date.parse(date(a) ?? '') || 0);

export type AccountSort = 'name' | 'created' | 'seen';

// By the name people see by default, like the app's other lists (the server sorts by ID), with
// deactivated accounts last: they can't be changed any more.
export const sortAccounts = (users: ManagedUser[], by: AccountSort = 'name'): ManagedUser[] => {
  const order = {
    name: byName,
    created: newest((user) => user.createdAt),
    seen: newest((user) => user.lastSeenAt),
  }[by];
  return [...users].sort(
    (a, b) => Number(a.deactivated) - Number(b.deactivated) || order(a, b) || byName(a, b)
  );
};

export const accountStatus = (user: ManagedUser) => {
  if (user.deactivated) return 'deactivated';
  if (user.locked) return 'locked';
  return 'active';
};

// The list's filter: by role, or the accounts that can't log in.
export type AccountFilter = 'all' | 'user' | 'admin' | 'superadmin' | 'blocked';

export const matchesAccountFilter = (user: ManagedUser, filter: AccountFilter): boolean => {
  if (filter === 'all') return true;
  if (filter === 'blocked') return user.locked || user.deactivated;
  return user.role === filter;
};
