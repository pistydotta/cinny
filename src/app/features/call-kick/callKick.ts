import { ApiError, createApiRequest } from '../../utils/blazeroomApi';
import { tr } from '../translation/tr';

// Taking someone out of a call without touching the room (docs/calls.md in the monorepo).

export const CALL_KICK_TYPE = 'br.com.blazeroom.call_kick';

// The times the API accepts, in minutes; 0 lets them straight back in.
export const BLOCK_MINUTES = [0, 1, 5, 15, 60] as const;
export type BlockMinutes = typeof BLOCK_MINUTES[number];

export type LastKick = { by: string; agoMs: number; blockedMs: number };

// Anyone can send the event, and a reload shows the old ones again. So the app only acts on a kick
// the API confirms, and only if it came after `since`: this call, or this page, is younger otherwise.
export const isNewKick = (
  kick: LastKick | null,
  since: number,
  now = Date.now()
): kick is LastKick => !!kick && now - kick.agoMs > since;

export const createCallKickApi = (getToken: () => string | null, fetchImpl?: typeof fetch) => {
  const request = createApiRequest(getToken, fetchImpl);
  const path = (roomId: string, userId: string) =>
    `/api/calls/${encodeURIComponent(roomId)}/kicks/${encodeURIComponent(userId)}`;
  return {
    async kick(roomId: string, userId: string, minutes: BlockMinutes): Promise<void> {
      await request(path(roomId, userId), 'POST', { minutes });
    },
    async last(roomId: string, userId: string): Promise<LastKick | null> {
      return (await (await request(path(roomId, userId), 'GET')).json()).kick;
    },
    async allow(roomId: string, userId: string): Promise<void> {
      await request(path(roomId, userId), 'DELETE');
    },
  };
};

export const minutesLabel = (minutes: number): string =>
  minutes === 60
    ? tr('call_kick.hour', '1 h')
    : tr('call_kick.minutes', '{{n}} min', { n: minutes });

/** "0:42", or "59:03": what's left, rounded up so it never says 0:00 early. */
export const countdown = (ms: number): string => {
  const seconds = Math.max(0, Math.ceil(ms / 1000));
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;
};

export const callKickError = (error: unknown): string => {
  const code = error instanceof ApiError ? error.code : undefined;
  if (code === 'forbidden')
    return tr('call_kick.forbidden', 'You can only do this to someone with a lower role.');
  if (code === 'not_in_room') return tr('call_kick.gone', 'They are no longer in this room.');
  return tr('common.went_wrong', 'Something went wrong. Please try again.');
};

type TimelineEvent = {
  getType(): string;
  getContent(): Record<string, unknown>;
  getSender(): string | undefined;
  getTs(): number;
};

// The kick's own line already says it, so "left the call" right after it would say it twice.
const LEFT_BY_KICK_MS = 10_000;
export const leftByKick = <T extends TimelineEvent>(events: T[], left: T): boolean => {
  for (let i = events.lastIndexOf(left) - 1; i >= 0; i -= 1) {
    const event = events[i];
    if (left.getTs() - event.getTs() > LEFT_BY_KICK_MS) return false;
    const { user_id: target, lifted } = event.getContent();
    if (event.getType() === CALL_KICK_TYPE && target === left.getSender() && !lifted) return true;
  }
  return false;
};

export type CallKickLine = {
  target: string;
  minutes: number;
  lifted: boolean;
};

/** What the chat's line says, or undefined for content we didn't write. */
export const readCallKick = (content: Record<string, unknown>): CallKickLine | undefined => {
  const { user_id: target, minutes, lifted } = content;
  if (typeof target !== 'string' || !target.startsWith('@')) return undefined;
  if (lifted === true) return { target, minutes: 0, lifted: true };
  if (!BLOCK_MINUTES.some((m) => m === minutes)) return undefined;
  return { target, minutes: minutes as number, lifted: false };
};
