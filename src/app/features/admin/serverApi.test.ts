import { expect, it, vi } from 'vitest';
import { createServerApi, serverError } from './serverApi';
import { ApiError } from '../../utils/blazeroomApi';

it('lists and manages a server with the current token and no implicit enter request', async () => {
  const fetchImpl = vi.fn(
    async (_path: RequestInfo | URL, init?: RequestInit) =>
      new Response(init?.method === 'DELETE' ? null : JSON.stringify({ servers: [] }), {
        status: init?.method === 'DELETE' ? 204 : 200,
      })
  );
  const api = createServerApi(() => 'test', fetchImpl);
  const base = '/api/superadmin/servers';
  const path = `${base}/!a%2Fb%3Atest`;
  expect(await api.list()).toEqual([]);
  await api.get('!a/b:test');
  const actions = api.forServer('!a/b:test');
  await actions.role('@m:test', 'mod');
  await actions.remove('kick', '@m:test', 'spam');
  await actions.remove('ban', '@m:test');
  await actions.settings({ invite: 'owner' });
  await actions.rename('New');
  await actions.rename('Chat', '!room');
  await actions.deleteRoom('!room:test');
  await actions.enter(true);
  await actions.leave();
  expect(
    fetchImpl.mock.calls.map(([url, init]) => [
      url,
      init?.method,
      init?.body && JSON.parse(String(init.body)),
    ])
  ).toEqual([
    [base, 'GET', undefined],
    [path, 'GET', undefined],
    [`${path}/role`, 'POST', { userId: '@m:test', role: 'mod' }],
    [`${path}/kick`, 'POST', { userId: '@m:test', reason: 'spam' }],
    [`${path}/ban`, 'POST', { userId: '@m:test' }],
    [`${path}/settings`, 'POST', { invite: 'owner' }],
    [`${path}/rename`, 'POST', { name: 'New' }],
    [`${path}/rename`, 'POST', { name: 'Chat', roomId: '!room' }],
    ['/api/spaces/!a%2Fb%3Atest/rooms/!room%3Atest', 'DELETE', { confirmRoomId: '!room:test' }],
    [`${path}/enter`, 'POST', { hidden: true }],
    [`${path}/leave`, 'POST', {}],
  ]);
  fetchImpl.mock.calls.forEach(([, init]) =>
    expect(init?.headers).toMatchObject({ Authorization: 'Bearer test' })
  );
});

it.each([
  ['owner_protected', 'owner'],
  ['banned', 'banned from'],
  ['no_way_in', 'invite you'],
  ['no_such_server', 'no longer exists'],
])('explains %s', (code, message) => {
  expect(serverError(new ApiError(code, 403))).toContain(message);
});
