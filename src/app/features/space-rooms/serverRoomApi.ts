import { ApiError, ApiRequest } from '../../utils/blazeroomApi';

type ServerRoomOptions = {
  name: string;
  topic?: string;
  voice: boolean;
  private: boolean;
  encryption: boolean;
  invite: string[];
};

export type CreatedServerRoom = {
  roomId: string;
  // Picks the server couldn't invite: the room exists, they have to be invited again.
  notInvited: string[];
};

// Only an absent owner lets us create as the current user. Other failures may mean the
// request was refused or the room already exists and we missed the reply.
export async function createServerRoom(
  request: ApiRequest,
  spaceId: string,
  options: ServerRoomOptions
): Promise<CreatedServerRoom | undefined> {
  const path = `/api/spaces/${encodeURIComponent(spaceId)}/rooms`;
  try {
    const response = await request(path, 'POST', {
      ...options,
      invite: options.private ? options.invite : [],
    });
    const { roomId, notInvited } = await response.json();
    if (typeof roomId !== 'string' || !roomId) throw new Error('Missing room ID');
    return {
      roomId,
      notInvited: Array.isArray(notInvited)
        ? notInvited.filter((userId): userId is string => typeof userId === 'string')
        : [],
    };
  } catch (error) {
    if (error instanceof ApiError && error.status === 409 && error.code === 'owner_absent') {
      return undefined;
    }
    throw error;
  }
}
