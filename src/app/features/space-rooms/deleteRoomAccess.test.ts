import { describe, expect, it } from 'vitest';
import { canDeleteRooms, DELETE_ROOM } from './deleteRoomAccess';

const v12 = { sender: '@ana', content: { type: 'm.space', room_version: '12' } };
const v11 = { sender: '@ana', content: { type: 'm.space', room_version: '11' } };
const power = { users: { '@adm': 100, '@mod': 50 } };
const modsToo = { ...power, events: { [DELETE_ROOM]: 50 } };
const can = (userId: string, levels: object = power, create = v12, superadmin = false) =>
  canDeleteRooms(create, levels, userId, superadmin);

describe('canDeleteRooms', () => {
  it('is for admins by default, and mods when the server allows it', () => {
    expect(can('@adm')).toBe(true);
    expect(can('@mod')).toBe(false);
    expect(can('@mod', modsToo)).toBe(true);
    expect(can('@caio', modsToo)).toBe(false);
  });

  it('needs the level to unlink rooms from the server as well', () => {
    const closed = { ...power, events: { [DELETE_ROOM]: 50, 'm.space.child': 100 } };
    expect(can('@mod', closed)).toBe(false);
    expect(can('@adm', closed)).toBe(true);
    expect(can('@caio', { users: {}, events: { [DELETE_ROOM]: 0 } })).toBe(false);
  });

  it('always includes the owner', () => {
    expect(can('@ana')).toBe(true);
    expect(canDeleteRooms(v12, undefined, '@ana', false)).toBe(true);
    // Before version 12 the owner's power is an ordinary level.
    expect(can('@ana', { users: { '@ana': 50 } }, v11)).toBe(true);
    expect(can('@ana', { users: {} }, v11)).toBe(false);
  });

  it('includes superadmins, but only in servers', () => {
    expect(can('@root', power, v12, true)).toBe(true);
    expect(canDeleteRooms({ sender: '@ana', content: {} }, power, '@root', true)).toBe(false);
    expect(canDeleteRooms(undefined, power, '@root', true)).toBe(false);
  });
});
