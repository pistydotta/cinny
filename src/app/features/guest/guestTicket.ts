import { useSyncExternalStore } from 'react';

// What lets a guest back in, as they have no password: a secret from the API, kept in this
// browser only (docs/guests.md).
export type GuestTicket = {
  ticket: string;
  userId: string;
  // waiting: an admin still has to answer. approved: may sign in, hasn't yet. entered: has.
  step: 'waiting' | 'approved' | 'entered';
};

const KEY = 'blazeroom_guest';
const STEPS = ['waiting', 'approved', 'entered'];

export const parseGuestTicket = (raw: string | null): GuestTicket | undefined => {
  if (!raw) return undefined;
  try {
    const { ticket, userId, step } = JSON.parse(raw) ?? {};
    return typeof ticket === 'string' && typeof userId === 'string' && STEPS.includes(step)
      ? { ticket, userId, step }
      : undefined;
  } catch {
    return undefined;
  }
};

const readRaw = (): string | null => {
  try {
    return localStorage.getItem(KEY);
  } catch {
    return null;
  }
};

// Read once per change, so the hook below gets the same object until it really changes. The
// browser may refuse storage: then the ticket lives as long as the tab.
let current = parseGuestTicket(readRaw());
const listeners = new Set<() => void>();
const changed = (next: GuestTicket | undefined) => {
  current = next;
  listeners.forEach((listener) => listener());
};

const store = (ticket: GuestTicket | undefined) => {
  try {
    if (ticket) localStorage.setItem(KEY, JSON.stringify(ticket));
    else localStorage.removeItem(KEY);
  } catch {
    // Kept in memory only.
  }
};

export const readGuestTicket = (): GuestTicket | undefined => current;

export const saveGuestTicket = (ticket: GuestTicket) => {
  store(ticket);
  changed(ticket);
};

export const clearGuestTicket = () => {
  store(undefined);
  changed(undefined);
};

// Logging out empties the browser's storage. The ticket stays: without a password it is the
// only way back into the account.
export const clearStorageKeepingGuest = () => {
  window.localStorage.clear();
  if (current) store(current);
};

const subscribe = (listener: () => void) => {
  // Another tab may enter, leave or make the password.
  const onStorage = (event: StorageEvent) => {
    if (event.key === KEY) changed(parseGuestTicket(event.newValue));
  };
  listeners.add(listener);
  window.addEventListener('storage', onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener('storage', onStorage);
  };
};

export const useGuestTicket = (): GuestTicket | undefined =>
  useSyncExternalStore(subscribe, readGuestTicket);
