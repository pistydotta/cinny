import { describe, expect, it, vi } from 'vitest';
import { fetchInviter } from './inviter';

const respond = (status: number, body?: unknown) =>
  vi
    .fn()
    .mockResolvedValue(new Response(body === undefined ? null : JSON.stringify(body), { status }));

describe('fetchInviter', () => {
  it('asks without a login and returns the name and picture', async () => {
    const fetchImpl = respond(200, { displayName: 'Ana', avatar: 'data:image/png;base64,AAAA' });
    expect(await fetchInviter('ab/c', fetchImpl)).toEqual({
      displayName: 'Ana',
      avatar: 'data:image/png;base64,AAAA',
    });
    expect(fetchImpl).toHaveBeenCalledWith('/api/invites/ab%2Fc/inviter', { method: 'GET' });
  });

  it('keeps only an image data: URL as the picture', async () => {
    const avatarOf = async (avatar: unknown) =>
      (await fetchInviter('t', respond(200, { displayName: 'Ana', avatar })))?.avatar;
    expect(await avatarOf(null)).toBeNull();
    expect(await avatarOf('https://elsewhere.example/a.png')).toBeNull();
    expect(await avatarOf('data:text/html,hi')).toBeNull();
  });

  it('shows nothing for a bad link, too many lookups, odd answers or no server', async () => {
    expect(await fetchInviter('t', respond(404, { error: 'no_such_invite' }))).toBeNull();
    expect(await fetchInviter('t', respond(429, { error: 'rate_limited' }))).toBeNull();
    expect(await fetchInviter('t', respond(200, { displayName: '' }))).toBeNull();
    expect(await fetchInviter('t', respond(200, null))).toBeNull();
    expect(await fetchInviter('t', vi.fn().mockRejectedValue(new TypeError('down')))).toBeNull();
  });
});
