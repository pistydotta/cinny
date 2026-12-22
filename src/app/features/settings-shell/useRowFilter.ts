import { useEffect, useState } from 'react';
import { matchesSearch, searchWords } from './settingsSearch';

const HIDDEN = 'data-search-hidden';
const ROW = '[data-settings-row]';

// Hides the rows that don't match the search, then the groups and sections left empty. It works
// on what is on screen, so it also catches rows a section loads later.
export function useRowFilter(body: HTMLElement | null, query: string): boolean {
  const [anyMatch, setAnyMatch] = useState(true);

  useEffect(() => {
    if (!body) return undefined;
    const words = searchWords(query);

    const apply = () => {
      body.querySelectorAll(`[${HIDDEN}]`).forEach((el) => el.removeAttribute(HIDDEN));
      if (words.length === 0) {
        setAnyMatch(true);
        return;
      }
      let matches = 0;
      body.querySelectorAll<HTMLElement>('[data-settings-section]').forEach((section) => {
        const before = matches;
        section.querySelectorAll<HTMLElement>(ROW).forEach((row) => {
          const group = row.closest('[data-settings-group]');
          if (
            matchesSearch(
              words,
              section.dataset.settingsSection,
              group?.querySelector(':scope > h2')?.textContent,
              row.textContent,
              row.dataset.settingsRow
            )
          )
            matches += 1;
          else row.setAttribute(HIDDEN, '');
        });
        if (matches === before) section.setAttribute(HIDDEN, '');
        section.querySelectorAll('[data-settings-group]').forEach((group) => {
          if (!group.querySelector(`${ROW}:not([${HIDDEN}])`)) group.setAttribute(HIDDEN, '');
        });
      });
      setAnyMatch(matches > 0);
    };

    apply();
    if (words.length === 0) return undefined;
    const observer = new MutationObserver(apply);
    observer.observe(body, { childList: true, subtree: true });
    return () => observer.disconnect();
  }, [body, query]);

  return anyMatch;
}
