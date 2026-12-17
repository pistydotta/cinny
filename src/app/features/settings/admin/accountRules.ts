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

// By the name people see, like the app's other lists (the server sorts by ID), with deactivated
// accounts last: they can't be changed any more.
export const sortAccounts = (users: ManagedUser[]): ManagedUser[] =>
  [...users].sort(
    (a, b) =>
      Number(a.deactivated) - Number(b.deactivated) ||
      sortName(a).localeCompare(sortName(b), undefined, { sensitivity: 'base' })
  );

export const accountStatus = (user: ManagedUser) => {
  if (user.deactivated) return 'deactivated';
  if (user.locked) return 'locked';
  return 'active';
};

export type AccountStatus = ReturnType<typeof accountStatus> | 'all';
