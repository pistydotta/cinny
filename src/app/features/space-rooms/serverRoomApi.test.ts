import { expect, it, vi } from 'vitest';
import { ApiError } from '../../utils/blazeroomApi';
import { createServerRoom } from './serverRoomApi';

const room = {
  name: 'Game night',
  topic: 'Plans',
  voice: true,
  private: true,
  encryption: false,
  invite: ['@alex:test', '@sam:test'],
};

it('asks the owner to create the private room with the selected members', async () => {
  const request = vi.fn().mockResolvedValue(new Response('{"roomId":"!r:test"}'));
  await expect(createServerRoom(request, '!s:test', room)).resolves.toEqual({
    roomId: '!r:test',
    notInvited: [],
  });
  expect(request.mock.calls).toEqual([['/api/spaces/!s%3Atest/rooms', 'POST', room]]);
});

it('passes on the picks the server could not invite', async () => {
  const request = vi
    .fn()
    .mockResolvedValue(new Response('{"roomId":"!r:test","notInvited":["@edu:test",3]}'));
  await expect(createServerRoom(request, '!s:test', room)).resolves.toEqual({
    roomId: '!r:test',
    notInvited: ['@edu:test'],
  });
});

it('drops previous picks when switching back to the whole server', async () => {
  const request = vi.fn().mockResolvedValue(new Response('{"roomId":"!r:test"}'));
  const everyone = { ...room, private: false, voice: false, encryption: true };
  await createServerRoom(request, '!s:test', everyone);
  expect(request).toHaveBeenCalledWith('/api/spaces/!s%3Atest/rooms', 'POST', {
    ...everyone,
    invite: [],
  });
});

it('signals client creation only for a confirmed absent owner', async () => {
  const request = vi.fn().mockRejectedValue(new ApiError('owner_absent', 409));
  await expect(createServerRoom(request, '!s:test', room)).resolves.toBeUndefined();
});

it.each([
  new ApiError('cannot_create', 403),
  new ApiError('owner_absent', 403),
  new ApiError('conflict', 409),
  new ApiError('network', 0),
])('propagates %s without retrying', async (error) => {
  const request = vi.fn().mockRejectedValue(error);
  await expect(createServerRoom(request, '!s:test', room)).rejects.toBe(error);
  expect(request).toHaveBeenCalledTimes(1);
});

it('does not fall back on an incomplete success response', async () => {
  const request = vi.fn().mockResolvedValue(new Response('{}'));
  await expect(createServerRoom(request, '!s:test', room)).rejects.toThrow();
});
