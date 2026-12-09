import { createApiRequest } from '../../../../utils/blazeroomApi';

// Cups (api/src/football/cups.js): a knockout bracket the organizer runs. The API works out who
// plays whom; this only shows what it sends.

export type CupEntry = { name: string; team: string | null };

// An entry's index, -1 for a bye, null while an earlier match decides it.
export type Slot = number | null;

export type CupMatch = {
  id: string;
  a: Slot;
  b: Slot;
  score: [number, number] | null;
  pens: [number, number] | null;
  winner: Slot;
  loser: Slot;
};

export type Bracket = {
  rounds: CupMatch[][];
  third: CupMatch | null;
  champion: Slot;
  runnerUp: Slot;
  thirdPlace: Slot;
};

export type Cup = {
  id: string;
  name: string;
  owner: string;
  entries: CupEntry[];
  thirdPlace: boolean;
  bracket: Bracket;
  createdAt: string;
  updatedAt: string;
};

export type CupSummary = {
  id: string;
  name: string;
  owner: string;
  size: number;
  champion: CupEntry | null;
  played: number;
  total: number;
  updatedAt: string;
};

export type NewCup = { name: string; entries: CupEntry[]; shuffle: boolean; thirdPlace: boolean };

export const createCupApi = (getToken: () => string | null) => {
  const request = createApiRequest(getToken);
  const path = (id: string, rest = '') => `/api/football/cups/${encodeURIComponent(id)}${rest}`;
  const cupOf = async (res: Response): Promise<Cup> => (await res.json()).cup;
  return {
    list: async (): Promise<CupSummary[]> =>
      (await (await request('/api/football/cups', 'GET')).json()).cups,
    get: async (id: string) => cupOf(await request(path(id), 'GET')),
    create: async (cup: NewCup) => cupOf(await request('/api/football/cups', 'POST', cup)),
    rename: async (id: string, name: string) => cupOf(await request(path(id), 'PATCH', { name })),
    setEntry: async (id: string, n: number, entry: CupEntry) =>
      cupOf(await request(path(id, `/entries/${n}`), 'PUT', entry)),
    setResult: async (
      id: string,
      match: string,
      score: [number, number],
      pens?: [number, number]
    ) => cupOf(await request(path(id, `/results/${match}`), 'PUT', { score, pens })),
    clearResult: async (id: string, match: string) =>
      cupOf(await request(path(id, `/results/${match}`), 'DELETE')),
    remove: async (id: string): Promise<void> => {
      await request(path(id), 'DELETE');
    },
  };
};

export type CupApi = ReturnType<typeof createCupApi>;
