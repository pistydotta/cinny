import { ApiError, createApiRequest } from '../../utils/blazeroomApi';
import { deleteServerRoom } from '../space-rooms/roomDeletion';
import { Role, ServerSettings } from '../server-roles/roles';
import { tr } from '../translation/tr';
import { adminErrorMessage } from './adminApi';

export type ServerSummary = {
  spaceId: string;
  name: string;
  owner: string | null;
  members: number;
};
export type ServerMember = { userId: string; displayName: string | null; role: Role | 'owner' };
export type ServerRoom = {
  roomId: string;
  name: string;
  members: number;
  private: boolean;
  voice: boolean;
  createdBy: string | null;
  inServer: boolean;
};
export type ServerDetails = Omit<ServerSummary, 'members'> & {
  settings: ServerSettings;
  me: { membership: string | null; hidden: boolean };
  members: ServerMember[];
  rooms: ServerRoom[];
};

export function createServerApi(getToken: () => string | null, fetchImpl?: typeof fetch) {
  const request = createApiRequest(getToken, fetchImpl);
  const base = '/api/superadmin/servers';
  const path = (id: string) => `${base}/${encodeURIComponent(id)}`;
  return {
    async list(): Promise<ServerSummary[]> {
      const response = await request(base, 'GET');
      return (await response.json()).servers;
    },
    async get(id: string): Promise<ServerDetails> {
      return (await request(path(id), 'GET')).json();
    },
    forServer(id: string) {
      const post = (action: string, body: object) => request(`${path(id)}/${action}`, 'POST', body);
      return {
        remove: (action: 'kick' | 'ban', userId: string, reason?: string) =>
          post(action, { userId, reason }),
        role: (userId: string, role: Role) => post('role', { userId, role }),
        rename: (name: string, roomId?: string) => post('rename', { name, roomId }),
        settings: (patch: Partial<ServerSettings>) => post('settings', patch),
        enter: (hidden: boolean) => post('enter', { hidden }),
        leave: () => post('leave', {}),
        deleteRoom: (roomId: string) => deleteServerRoom(request, id, roomId),
      };
    },
  };
}

export function serverError(error: unknown) {
  if (error instanceof ApiError) {
    switch (error.code) {
      case 'owner_protected':
        return tr('servers.protected', 'You cannot change the owner’s role or remove them.');
      case 'banned':
        return tr('servers.banned', 'You are banned from this server or room.');
      case 'no_way_in':
        return tr('servers.no_way_in', 'No one inside can invite you.');
      case 'no_such_server':
        return tr('servers.gone', 'This server no longer exists.');
      default:
        break;
    }
  }
  return adminErrorMessage(error);
}
