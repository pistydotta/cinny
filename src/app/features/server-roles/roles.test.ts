import { describe, expect, it } from 'vitest';
import {
  DELETE_ROOM,
  demotionCopy,
  readSettings,
  removedRole,
  roleServerId,
  updateSettings,
  visibleRole,
} from './roles';

describe('server permissions', () => {
  it('defaults to member invites and admin deletion', () => {
    expect(readSettings({})).toEqual({ invite: 'everyone', modsDeleteRooms: false });
  });
  it('changes only the requested power and preserves non-members and unrelated levels', () => {
    const levels = { invite: 100, users: { '@hidden:test': 150 }, events: { 'm.room.name': 50 } };
    const enabled = updateSettings(levels, { modsDeleteRooms: true });
    expect(enabled).toEqual({ ...levels, events: { 'm.room.name': 50, [DELETE_ROOM]: 50 } });
    expect(levels.events).toEqual({ 'm.room.name': 50 });
    expect(readSettings(enabled).modsDeleteRooms).toBe(true);
    expect(updateSettings(enabled, { modsDeleteRooms: false }).events?.[DELETE_ROOM]).toBe(100);
  });
  it.each<['everyone' | 'mods' | 'admins' | 'owner', number]>([
    ['everyone', 0],
    ['mods', 50],
    ['admins', 100],
    ['owner', 150],
  ])('maps %s both ways', (invite, level) => {
    expect(updateSettings({ invite: 40 }, { invite })).toEqual({ invite: level });
    expect(readSettings({ invite: level }).invite).toBe(invite);
  });
});

describe('server roles', () => {
  it('only shows joined members without the hidden marker', () => {
    expect(visibleRole('join', {})).toBe(true);
    expect(visibleRole('join', { 'br.com.blazeroom.hidden': false })).toBe(true);
    expect(visibleRole('join', { 'br.com.blazeroom.hidden': true })).toBe(false);
    [undefined, 'leave', 'invite', 'ban', 'knock'].forEach((m) =>
      expect(visibleRole(m)).toBe(false)
    );
  });
  it('prefers active canonical parents and handles old child-only rooms and standalone rooms', () => {
    const via = ['test'];
    expect(
      roleServerId(
        [
          { id: '!z', via, canonical: true },
          { id: '!a', via },
          { id: '!old', via: [], canonical: true },
        ],
        ['!fallback']
      )
    ).toBe('!z');
    expect(
      roleServerId([
        { id: '!b', via },
        { id: '!a', via },
      ])
    ).toBe('!a');
    expect(roleServerId([], ['!fallback'])).toBe('!fallback');
    expect(roleServerId([])).toBeUndefined();
  });
  it('warns on loss of a role, including admin to mod, but not a promotion', () => {
    expect(removedRole(50, 0)).toBe('mod');
    expect(removedRole(100, 50)).toBe('admin');
    expect(removedRole(100, 0)).toBe('admin');
    expect(removedRole(50, 100)).toBeUndefined();
    expect(removedRole(0, 0)).toBeUndefined();
    const copy = demotionCopy('mod', 'Bruno', 'Amigos', 8);
    expect(copy.title).toContain('Bruno');
    expect(copy.description).toContain('Amigos');
    expect(copy.description).toContain('8 rooms');
  });
});
