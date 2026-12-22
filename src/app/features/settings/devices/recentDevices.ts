type Seen = { last_seen_ts?: number };

const RECENT_MS = 30 * 24 * 60 * 60 * 1000;
const MAX_RECENT = 5;

// Newest first, with the ones not used lately apart: a list of years of old sign-ins hides the
// one that matters. A device the server never saw active counts as old.
export function splitDevices<T extends Seen>(
  devices: T[],
  now: number
): { recent: T[]; older: T[] } {
  const sorted = [...devices].sort((a, b) => (b.last_seen_ts ?? 0) - (a.last_seen_ts ?? 0));
  const count = sorted.findIndex(
    (device, i) => i >= MAX_RECENT || (device.last_seen_ts ?? 0) < now - RECENT_MS
  );
  const end = count === -1 ? sorted.length : count;
  return { recent: sorted.slice(0, end), older: sorted.slice(end) };
}

// Device names are free text ("blazeroom on Windows", "Pixel 8"), so this only picks an icon.
export const looksLikePhone = (name?: string): boolean =>
  /android|iphone|ipad|ios|phone|mobile|pixel|galaxy|xiaomi|redmi/i.test(name ?? '');
