import { describe, expect, it } from 'vitest';
import { ManagedUser } from '../../admin/adminApi';
import {
  accountStatus,
  matchesAccountFilter,
  readOnlyReason,
  sortAccounts,
  switchableRole,
} from './accountRules';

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

describe('sorting and filtering accounts', () => {
  const bia = account({ userId: '@bia:x', createdAt: '2026-01-02', lastSeenAt: '2026-12-01' });
  const ana = account({ userId: '@ana:x', createdAt: '2026-03-01', lastSeenAt: null });
  const caio = account({ userId: '@caio:x', createdAt: null, lastSeenAt: '2026-12-20' });
  const gone = account({ userId: '@aaa:x', createdAt: '2026-12-01', deactivated: true });
  const ids = (users: ManagedUser[]) => users.map((user) => user.userId);

  it('sorts by name, newest account or last seen, deactivated last', () => {
    const all = [bia, gone, caio, ana];
    expect(ids(sortAccounts(all))).toEqual(['@ana:x', '@bia:x', '@caio:x', '@aaa:x']);
    expect(ids(sortAccounts(all, 'created'))).toEqual(['@ana:x', '@bia:x', '@caio:x', '@aaa:x']);
    expect(ids(sortAccounts(all, 'seen'))).toEqual(['@caio:x', '@bia:x', '@ana:x', '@aaa:x']);
  });

  it('filters by role, or by accounts that cannot log in', () => {
    const admin = account({ role: 'admin' });
    const locked = account({ locked: true });
    expect(matchesAccountFilter(admin, 'admin')).toBe(true);
    expect(matchesAccountFilter(admin, 'user')).toBe(false);
    expect(matchesAccountFilter(account({ role: 'superadmin' }), 'superadmin')).toBe(true);
    expect(matchesAccountFilter(locked, 'blocked')).toBe(true);
    expect(matchesAccountFilter(gone, 'blocked')).toBe(true);
    expect(matchesAccountFilter(bia, 'blocked')).toBe(false);
    expect(matchesAccountFilter(account({ role: 'bot' }), 'all')).toBe(true);
  });
});
