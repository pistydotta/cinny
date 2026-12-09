import { useEffect, useState } from 'react';

// Who sent the invite link: a name and, if they have one, their picture as a data: URL.
export type Inviter = { displayName: string; avatar: string | null };

// Public: the visitor has no account yet (api/src/inviterRoutes.js). Anything but a clear answer
// (a bad or used link, too many lookups, no server) shows nothing.
export const fetchInviter = async (
  token: string,
  fetchImpl: typeof fetch = (...args) => fetch(...args)
): Promise<Inviter | null> => {
  try {
    const res = await fetchImpl(`/api/invites/${encodeURIComponent(token)}/inviter`, {
      method: 'GET',
    });
    if (!res.ok) return null;
    const body: unknown = await res.json();
    if (typeof body !== 'object' || body === null) return null;
    const { displayName, avatar } = body as Record<string, unknown>;
    if (typeof displayName !== 'string' || !displayName) return null;
    return {
      displayName,
      avatar: typeof avatar === 'string' && avatar.startsWith('data:image/') ? avatar : null,
    };
  } catch {
    return null;
  }
};

export const useInviter = (token: string | undefined): Inviter | null => {
  const [inviter, setInviter] = useState<Inviter | null>(null);
  useEffect(() => {
    setInviter(null);
    if (!token) return undefined;
    let live = true;
    fetchInviter(token).then((found) => {
      if (live) setInviter(found);
    });
    return () => {
      live = false;
    };
  }, [token]);
  return inviter;
};
