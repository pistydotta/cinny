import { ApiError, createApiRequest } from '../../utils/blazeroomApi';
import { tr } from '../translation/tr';

// Matches api/src/guests.js and guestRoutes.js.
export const MESSAGE_MAX = 140;
export const GUEST_PASSWORD_MIN = 8;
export const CODE_MINUTES = 20;

export type GuestHold = { ticket: string; userId: string };
export type GuestStatus = 'pending' | 'approved' | 'denied' | 'active' | 'gone';

type Fetch = typeof fetch;

// The visitor has no session yet: the ticket in the body says who is asking.
export const createGuestApi = (fetchImpl: Fetch = (...args) => fetch(...args)) => {
  const request = createApiRequest(() => null, fetchImpl);
  return {
    async enter(username: string, code: string, ticket?: string): Promise<GuestHold> {
      const res = await request('/api/guest/enter', 'POST', { username, code, ticket });
      return (await res.json()) as GuestHold;
    },
    async ask(username: string, message: string, ticket?: string): Promise<GuestHold> {
      const res = await request('/api/guest/requests', 'POST', { username, message, ticket });
      return (await res.json()) as GuestHold;
    },
    async status(ticket: string): Promise<GuestStatus> {
      const res = await request('/api/guest/status', 'POST', { ticket });
      return ((await res.json()) as { status: GuestStatus }).status;
    },
    async cancel(ticket: string): Promise<void> {
      await request('/api/guest/cancel', 'POST', { ticket });
    },
    // A password made for this one sign-in; the guest never sees it.
    async session(ticket: string): Promise<{ userId: string; password: string }> {
      const res = await request('/api/guest/session', 'POST', { ticket });
      return (await res.json()) as { userId: string; password: string };
    },
  };
};

export const guestApi = createGuestApi();

export const registerGuest = async (
  getToken: () => string | null,
  password: string,
  fetchImpl?: Fetch
): Promise<void> => {
  await createApiRequest(getToken, fetchImpl)('/api/guest/register', 'POST', { password });
};

export const guestErrorMessage = (error: unknown): string => {
  // From signing in to Matrix (LoginError in pages/auth/login/loginUtil.ts).
  if ((error as { errcode?: string } | undefined)?.errcode === 'RateLimited') {
    return tr(
      'guest.error.busy',
      'Too many people are entering at once. Wait a minute and try again.'
    );
  }
  switch (error instanceof ApiError ? error.code : '') {
    case 'wrong_code':
      return tr(
        'guest.error.wrong_code',
        'Wrong or expired code. Each one lasts {{n}} minutes: check the letters or ask for a new one.',
        { n: CODE_MINUTES }
      );
    case 'user_taken':
      return tr('guest.error.user_taken', 'Someone already uses this name. Pick another one.');
    case 'invalid_username':
      return tr('guest.error.invalid_username', "This name can't be used. Pick another one.");
    case 'rate_limited':
      return tr('guest.error.rate_limited', 'Too many tries. Wait a while and try again.');
    case 'too_many_requests':
      return tr(
        'guest.error.too_many_requests',
        'There are too many requests waiting right now. Try again later, or ask someone for a code.'
      );
    case 'weak_password':
      return tr('guest.error.weak_password', 'Use at least {{n}} characters.', {
        n: GUEST_PASSWORD_MIN,
      });
    case 'network':
      return tr('guest.error.network', "Couldn't reach the server. Check your connection.");
    default:
      return tr('common.went_wrong', 'Something went wrong. Try again in a moment.');
  }
};
