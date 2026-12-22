import { describe, expect, it } from 'vitest';
import { matchesSearch, searchWords } from './settingsSearch';

describe('settings search', () => {
  it('ignores case, accents and extra spaces', () => {
    expect(matchesSearch(searchWords('  NOTIFICACOES '), 'Notificações')).toBe(true);
    expect(matchesSearch(searchWords('notificações'), 'notificacoes')).toBe(true);
  });

  it('finds words spread over the section, the group and the row', () => {
    const words = searchWords('sound notifications');
    expect(matchesSearch(words, 'Notifications', undefined, 'Sound')).toBe(true);
    expect(matchesSearch(words, 'Voice & video', 'Sound', 'Output volume')).toBe(false);
  });

  it('has no words for an empty search', () => {
    expect(searchWords('   ')).toEqual([]);
  });
});
