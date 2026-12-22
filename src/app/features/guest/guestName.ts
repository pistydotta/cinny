// Matches the server's rule (api/src/guestRoutes.js).
const NAME_MIN = 2;
const NAME_MAX = 24;
export const CODE_LENGTH = 4;

// People type "Zé da Silva"; a username only takes plain lowercase. The page shows the result
// under the field, so nothing they typed changes under their fingers.
export const guestSlug = (typed: string): string =>
  typed
    .toLowerCase()
    .normalize('NFD')
    .replace(/[^a-z0-9._\s-]/g, '')
    .trim()
    .replace(/\s+/g, '-')
    .slice(0, NAME_MAX);

export type GuestNameProblem = 'short' | 'start';

export const guestNameProblem = (slug: string): GuestNameProblem | undefined => {
  if (slug.length < NAME_MIN) return 'short';
  if (!/^[a-z]/.test(slug)) return 'start';
  return undefined;
};

export const cleanCode = (typed: string): string =>
  typed
    .toUpperCase()
    .replace(/[^A-Z]/g, '')
    .slice(0, CODE_LENGTH);

export const shortGuestId = (userId: string): string => userId.replace(/:.*$/, '');
