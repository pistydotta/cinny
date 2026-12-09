import { createApiRequest } from '../../../utils/blazeroomApi';
import { GameKind, GameTable, TableSummary } from './types';

export const createTableGamesApi = (getToken: () => string | null) => {
  const request = createApiRequest(getToken);
  const json = async <T>(path: string, method: string, body?: unknown): Promise<T> =>
    (await request(`/api/games/tables${path}`, method, body)).json();
  return {
    list: (kind: GameKind) => json<TableSummary[]>(`?kind=${kind}`, 'GET'),
    /** With `after`, waits until the table's revision is past it (or a while has passed). */
    get: (id: string, after?: number) =>
      json<GameTable>(
        `/${encodeURIComponent(id)}${after === undefined ? '' : `?after=${after}`}`,
        'GET'
      ),
    create: (
      kind: GameKind,
      name: string,
      stake: number,
      capacity: number,
      inviteOnly = false,
      blockExactTotal = false
    ) =>
      json<GameTable>('', 'POST', {
        kind,
        name,
        stake,
        capacity,
        inviteOnly,
        ...(blockExactTotal ? { blockExactTotal } : {}),
      }),
    createChess: (
      name: string,
      options: {
        clock: { minutes: number; increment: number } | null;
        color: 'white' | 'black' | 'random';
        inviteOnly: boolean;
      }
    ) => json<GameTable>('', 'POST', { kind: 'chess', name, stake: 0, ...options }),
    /** The invite token lets me into an invite-only table I wasn't invited to. */
    join: (id: string, token?: string) =>
      json<GameTable>(`/${encodeURIComponent(id)}/join`, 'POST', token ? { token } : undefined),
    inviteLink: async (id: string, rotate = false) =>
      (
        await json<{ token: string }>(
          `/${encodeURIComponent(id)}/invite-link`,
          'POST',
          rotate ? { rotate } : undefined
        )
      ).token,
    rematch: (id: string) => json<GameTable>(`/${encodeURIComponent(id)}/rematch`, 'POST'),
    act: (s: GameTable, action: Record<string, unknown>) =>
      json<GameTable>(`/${encodeURIComponent(s.id)}/action`, 'POST', {
        version: s.version,
        action,
      }),
    comment: (id: string, text: string) =>
      json<GameTable>(`/${encodeURIComponent(id)}/comments`, 'POST', { text }),
  };
};
