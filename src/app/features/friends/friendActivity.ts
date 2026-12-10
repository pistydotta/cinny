import { tr } from '../translation/tr';

const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;

// "Visto há 2 h": when an offline friend was last active (useUserPresence's lastActiveTs, from
// the presence the server last sent). Zero or missing when the server never told us.
export const seenLabel = (at: number | undefined, now: number): string => {
  if (!at || at <= 0) return tr('friends.offline_status', 'Offline');
  const ago = Math.max(0, now - at);
  if (ago < MINUTE) return tr('friends.seen_now', 'Seen just now');
  if (ago < HOUR)
    return tr('friends.seen_minutes', 'Seen {{n}} min ago', { n: Math.floor(ago / MINUTE) });
  if (ago < DAY) return tr('friends.seen_hours', 'Seen {{n}} h ago', { n: Math.floor(ago / HOUR) });
  if (ago < 2 * DAY) return tr('friends.seen_yesterday', 'Seen yesterday');
  if (ago < 30 * DAY)
    return tr('friends.seen_days', 'Seen {{n}} days ago', { n: Math.floor(ago / DAY) });
  return tr('friends.seen_long_ago', 'Seen over a month ago');
};

// What an online friend is doing, when we know it: a call in one of our rooms first, then a
// game table (useLiveTables), else just their presence.
export const activityLabel = (
  presence: string | undefined,
  call: string | undefined,
  game: string | undefined
): string => {
  if (call) return tr('friends.in_call', 'In a call · {{room}}', { room: call });
  if (game) return tr('friends.playing', 'Playing {{game}}', { game });
  if (presence === 'unavailable') return tr('friends.away', 'Away');
  return tr('friends.online_status', 'Online');
};

// The search field: a friend matches on display name or user ID, ignoring case and accents.
const fold = (text: string) => text.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

export const matchesQuery = (query: string, ...fields: string[]): boolean => {
  const q = fold(query.trim());
  return q === '' || fields.some((field) => fold(field).includes(q));
};
