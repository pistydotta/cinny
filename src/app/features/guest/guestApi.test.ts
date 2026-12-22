import { describe, expect, it, vi } from 'vitest';
import { ApiError } from '../../utils/blazeroomApi';
import { createGuestApi, guestErrorMessage, registerGuest } from './guestApi';
import { createGuestAdminApi, shortDuration } from './guestAdminApi';

const answering = (status: number, body?: unknown) =>
  vi.fn(async () => new Response(body === undefined ? null : JSON.stringify(body), { status }));

describe('createGuestApi', () => {
  it('sends the ticket in the body, never in the address', async () => {
    const fetchImpl = answering(200, { status: 'pending', userId: '@ana:x' });
    expect(await createGuestApi(fetchImpl).status('secret')).toBe('pending');
    const [path, init] = fetchImpl.mock.calls[0] as unknown as [string, RequestInit];
    expect(path).toBe('/api/guest/status');
    expect(JSON.parse(String(init.body))).toEqual({ ticket: 'secret' });
  });

  it('passes on why the server refused', async () => {
    const api = createGuestApi(answering(403, { error: 'wrong_code' }));
    await expect(api.enter('ana', 'KMPT')).rejects.toMatchObject({ code: 'wrong_code' });
  });
});

describe('registerGuest', () => {
  it('sends the new password as the signed-in guest', async () => {
    const fetchImpl = answering(204);
    await registerGuest(() => 'token', 'long enough', fetchImpl);
    const [, init] = fetchImpl.mock.calls[0] as unknown as [string, RequestInit];
    expect(init.headers).toMatchObject({ Authorization: 'Bearer token' });
  });
});

describe('guestErrorMessage', () => {
  it('says what to do about each refusal', () => {
    expect(guestErrorMessage(new ApiError('wrong_code', 403))).toContain('20 minutes');
    expect(guestErrorMessage(new ApiError('user_taken', 409))).toContain('another');
    expect(guestErrorMessage(new Error('x'))).toContain('Something went wrong');
  });
});

describe('admin side', () => {
  it('writes the guest ID into the address safely', async () => {
    const fetchImpl = answering(204);
    await createGuestAdminApi(() => 't', fetchImpl).decide('@ana:example.org', true);
    const [path] = fetchImpl.mock.calls[0] as unknown as [string];
    expect(path).toBe('/api/admin/guests/%40ana%3Aexample.org/decision');
  });

  it('shows minutes, then hours', () => {
    expect(shortDuration(5_000)).toBe('1 min');
    expect(shortDuration(19.6 * 60_000)).toBe('20 min');
    expect(shortDuration(23.6 * 3_600_000)).toBe('24 h');
  });
});
