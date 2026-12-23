import { atom } from 'jotai';
import type { GuestRequest } from './guestAdminApi';

// Comes in a push in place of a room (api/src/guestAlerts.js): tapping it opens the requests.
export const GUEST_REQUESTS_ROOM = 'guest-requests';

// The push for the same request has this tag too, so a hidden tab doesn't show it twice.
export const requestTag = ({ userId, askedAt }: GuestRequest): string =>
  `guest-request:${userId}:${askedAt}`;

// Requests this admin has already looked at or closed, by tag.
export const seenRequestsAtom = atom<ReadonlySet<string>>(new Set<string>());

// Adds to the set only what is new, so nothing renders again for a list already seen.
export const withSeen = (
  seen: ReadonlySet<string>,
  requests: GuestRequest[]
): ReadonlySet<string> => {
  const added = requests.map(requestTag).filter((tag) => !seen.has(tag));
  return added.length ? new Set([...Array.from(seen), ...added]) : seen;
};

export const unseenRequests = (
  requests: GuestRequest[],
  seen: ReadonlySet<string>
): GuestRequest[] => requests.filter((request) => !seen.has(requestTag(request)));

// Admin > Guests opens, from the card or from a tapped notification.
export const guestRequestsOpenAtom = atom(false);

// How many are waiting, for the badge on the rail's Admin entry.
export const pendingGuestCountAtom = atom(0);
