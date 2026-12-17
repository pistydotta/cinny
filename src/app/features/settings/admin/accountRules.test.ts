import { describe, expect, it } from 'vitest';
import { ManagedUser } from '../../admin/adminApi';
import { accountStatus, readOnlyReason, sortAccounts, switchableRole } from './accountRules';

const account = (over: Partial<ManagedUser>): ManagedUser => ({
  userId: '@ana:x',
  displayName: null,
  role: 'user',
  locked: false,
  deactivated: false,
  createdAt: null,
  canEdit: false,
  canChangeRole: false,
  canDeactivate: false,
  ...over,
});

describe('readOnlyReason', () => {
  it('says nothing about an account that can be edited', () => {
    expect(readOnlyReason(account({ canEdit: true }), '@me:x')).toBeUndefined();
  });

  it('explains each read-only account', () => {
    expect(readOnlyReason(account({ deactivated: true }), '@me:x')).toMatch(/deactivated/);
    expect(readOnlyReason(account({ userId: '@me:x', role: 'admin' }), '@me:x')).toMatch(/you/);
    expect(readOnlyReason(account({ role: 'admin' }), '@me:x')).toMatch(/Only superadmins/);
    expect(readOnlyReason(account({ role: 'superadmin' }), '@me:x')).toMatch(/superadmin\.sh/);
    expect(readOnlyReason(account({ role: 'bot' }), '@me:x')).toMatch(/setup\.sh/);
  });
});

describe('switchableRole', () => {
  it('offers the switch only between user and admin, when the server allows it', () => {
    expect(switchableRole(account({ canChangeRole: true }))).toBe(true);
    expect(switchableRole(account({ canChangeRole: true, role: 'admin' }))).toBe(true);
    expect(switchableRole(account({ canChangeRole: false }))).toBe(false);
    expect(switchableRole(account({ canChangeRole: true, role: 'bot' }))).toBe(false);
  });
});

describe('sortAccounts', () => {
  it('sorts by the shown name, ignoring case and the @, with deactivated accounts last', () => {
    const sorted = sortAccounts([
      account({ userId: '@zed:x', deactivated: true }),
      account({ userId: '@bob:x' }),
      account({ userId: '@x1:x', displayName: 'ana' }),
      account({ userId: '@x2:x', displayName: 'Carla' }),
    ]);
    expect(sorted.map((user) => user.userId)).toEqual(['@x1:x', '@bob:x', '@x2:x', '@zed:x']);
  });
});

describe('accountStatus', () => {
  it('counts a locked, deactivated account only under deactivated', () => {
    expect(accountStatus(account({}))).toBe('active');
    expect(accountStatus(account({ locked: true }))).toBe('locked');
    expect(accountStatus(account({ locked: true, deactivated: true }))).toBe('deactivated');
  });
});
