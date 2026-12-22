// Matching for the settings search: accents and case don't count, and the words can sit in
// different places, so "som notificacoes" finds the Som row of the Notificações section.
const normalize = (text: string) =>
  text.normalize('NFD').replace(/\p{M}/gu, '').toLocaleLowerCase();

export const searchWords = (query: string): string[] =>
  normalize(query).split(/\s+/).filter(Boolean);

export const matchesSearch = (
  words: string[],
  ...texts: (string | null | undefined)[]
): boolean => {
  const text = normalize(texts.filter(Boolean).join(' '));
  return words.every((word) => text.includes(word));
};
