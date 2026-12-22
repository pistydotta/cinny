import type { IPowerLevels } from '../../hooks/usePowerLevels';
import { tr } from '../translation/tr';
import { HIDDEN } from './hiddenMember';

export const DELETE_ROOM = 'br.com.blazeroom.delete_room';
export const INVITES = { everyone: 0, mods: 50, admins: 100, owner: 150 };
export const ROLES = { admin: 100, mod: 50, member: 0 };
export type Role = keyof typeof ROLES;
export type ServerSettings = { modsDeleteRooms: boolean; invite: keyof typeof INVITES };

export function readSettings(levels: IPowerLevels): ServerSettings {
  const threshold = levels.invite ?? 0;
  let invite: ServerSettings['invite'] = 'everyone';
  if (threshold >= INVITES.owner) invite = 'owner';
  else if (threshold >= INVITES.admins) invite = 'admins';
  else if (threshold >= INVITES.mods) invite = 'mods';
  return {
    modsDeleteRooms: (levels.events?.[DELETE_ROOM] ?? 100) <= 50,
    invite,
  };
}

// Change just the requested field. In particular, never send a filtered list of users.
export function updateSettings(levels: IPowerLevels, patch: Partial<ServerSettings>): IPowerLevels {
  const next = { ...levels };
  if (patch.invite) next.invite = INVITES[patch.invite];
  if (patch.modsDeleteRooms !== undefined)
    next.events = { ...levels.events, [DELETE_ROOM]: patch.modsDeleteRooms ? 50 : 100 };
  return next;
}

export const visibleRole = (membership?: string, content?: Record<string, unknown>) =>
  membership === 'join' && content?.[HIDDEN] !== true;

// Match canonicalParent in the API. Older rooms can have only the space's child link.
export function roleServerId(
  parents: { id?: string; via?: unknown; canonical?: unknown }[],
  fallback: Iterable<string> = []
) {
  const active = parents.filter((p) => p.id && Array.isArray(p.via) && p.via.length);
  return (
    active
      .filter((p) => p.canonical === true)
      .map((p) => p.id)
      .sort()[0] ??
    active.map((p) => p.id).sort()[0] ??
    Array.from(fallback).sort()[0]
  );
}

export function removedRole(current: number, next: number) {
  if (current >= ROLES.admin && next < ROLES.admin) return 'admin';
  if (current >= ROLES.mod && next < ROLES.mod) return 'mod';
  return undefined;
}

export function demotionCopy(role: 'admin' | 'mod', name: string, server: string, rooms: number) {
  const title =
    role === 'admin'
      ? tr('server_roles.demote_admin', 'Remove {{name}} as admin?', { name })
      : tr('server_roles.demote_mod', 'Remove {{name}} as moderator?', { name });
  const roleName =
    role === 'admin'
      ? tr('server_roles.admin_lower', 'admin')
      : tr('server_roles.mod_lower', 'moderator');
  const description =
    rooms === 1
      ? tr(
          'server_roles.demote_one',
          'They will lose their {{role}} role across {{server}}, including its one room.',
          { role: roleName, server }
        )
      : tr(
          'server_roles.demote_all',
          'They will lose their {{role}} role across {{server}}, including all {{rooms}} rooms.',
          { role: roleName, server, rooms }
        );
  return { title, description };
}
