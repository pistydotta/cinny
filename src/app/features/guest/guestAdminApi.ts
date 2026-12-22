import { createApiRequest } from '../../utils/blazeroomApi';

export type GuestCode = { code: string; createdBy: string; expiresAt: string; uses: number };
export type GuestRequest = { userId: string; message: string | null; askedAt: string };
export type ActiveGuest = {
  userId: string;
  approvedBy: string | null;
  seenAt: string;
  expiresAt: string;
};
export type GuestsInfo = {
  codes: GuestCode[];
  requests: GuestRequest[];
  guests: ActiveGuest[];
};

// The admin side (api/src/adminRoutes.js).
export const createGuestAdminApi = (
  getToken: () => string | null,
  fetchImpl: typeof fetch = (...args) => fetch(...args)
) => {
  const request = createApiRequest(getToken, fetchImpl);
  const guestPath = (userId: string) => `/api/admin/guests/${encodeURIComponent(userId)}`;
  return {
    async list(): Promise<GuestsInfo> {
      return (await (await request('/api/admin/guests', 'GET')).json()) as GuestsInfo;
    },
    // Only who is waiting, for the alert.
    async requests(): Promise<GuestRequest[]> {
      const body = await (await request('/api/admin/guests/requests', 'GET')).json();
      return (body as { requests: GuestRequest[] }).requests;
    },
    async createCode(): Promise<void> {
      await request('/api/admin/guests/codes', 'POST', {});
    },
    async removeCode(code: string): Promise<void> {
      await request(`/api/admin/guests/codes/${encodeURIComponent(code)}`, 'DELETE');
    },
    async decide(userId: string, approve: boolean): Promise<void> {
      await request(`${guestPath(userId)}/decision`, 'POST', { approve });
    },
    async remove(userId: string): Promise<void> {
      await request(guestPath(userId), 'DELETE');
    },
  };
};

export type GuestAdminApi = ReturnType<typeof createGuestAdminApi>;

// "18 min", "22 h": the same in both languages. Under a minute counts as one.
export const shortDuration = (ms: number): string => {
  const minutes = Math.max(1, Math.round(ms / 60_000));
  return minutes < 90 ? `${minutes} min` : `${Math.round(minutes / 60)} h`;
};
