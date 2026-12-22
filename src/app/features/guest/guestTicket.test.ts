import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const fakeStorage = () => {
  const items = new Map<string, string>();
  return {
    getItem: (key: string) => items.get(key) ?? null,
    setItem: (key: string, value: string) => items.set(key, value),
    removeItem: (key: string) => items.delete(key),
    clear: () => items.clear(),
  };
};

describe('guest ticket', () => {
  let storage: ReturnType<typeof fakeStorage>;
  beforeEach(() => {
    vi.resetModules();
    storage = fakeStorage();
    vi.stubGlobal('localStorage', storage);
    vi.stubGlobal('window', { localStorage: storage });
  });
  afterEach(() => vi.unstubAllGlobals());

  const ticket = { ticket: 'secret', userId: '@ana:example.org', step: 'entered' } as const;

  it('ignores what is not a ticket', async () => {
    const { parseGuestTicket } = await import('./guestTicket');
    expect(parseGuestTicket(null)).toBeUndefined();
    expect(parseGuestTicket('nope')).toBeUndefined();
    expect(parseGuestTicket('null')).toBeUndefined();
    expect(parseGuestTicket('{"ticket":"x","userId":"@a:b","step":"other"}')).toBeUndefined();
    expect(parseGuestTicket(JSON.stringify(ticket))).toEqual(ticket);
  });

  it('survives a logout, which empties everything else', async () => {
    const { saveGuestTicket, clearStorageKeepingGuest, parseGuestTicket } = await import(
      './guestTicket'
    );
    storage.setItem('cinny_access_token', 'token');
    saveGuestTicket(ticket);
    clearStorageKeepingGuest();
    expect(storage.getItem('cinny_access_token')).toBeNull();
    expect(parseGuestTicket(storage.getItem('blazeroom_guest'))).toEqual(ticket);
  });

  it('is gone once the guest has a password', async () => {
    const { saveGuestTicket, clearGuestTicket, clearStorageKeepingGuest, readGuestTicket } =
      await import('./guestTicket');
    saveGuestTicket(ticket);
    clearGuestTicket();
    clearStorageKeepingGuest();
    expect(readGuestTicket()).toBeUndefined();
    expect(storage.getItem('blazeroom_guest')).toBeNull();
  });
});
