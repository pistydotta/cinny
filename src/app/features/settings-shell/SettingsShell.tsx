import React, { ReactNode, useEffect, useId, useState } from 'react';
import { Icon, Icons, IconSrc, Text } from 'folds';
import { TipIconButton } from '../tooltips/TipIconButton';
import { tr } from '../translation/tr';
import * as css from './settingsShell.css';

export type SettingsTabItem<T> = {
  page: T;
  name: string;
  icon: IconSrc;
};

const ROW = css.rowSelector;

// Hides the rows of the open tab that don't mention the query, and any section left empty.
// It works on what is on screen, so it also catches rows a page loads later.
function useRowFilter(body: HTMLElement | null, query: string): boolean {
  const [anyMatch, setAnyMatch] = useState(true);

  useEffect(() => {
    if (!body) return undefined;
    const needle = query.trim().toLocaleLowerCase();

    const apply = () => {
      body.querySelectorAll('[data-search-hidden]').forEach((el) => {
        el.removeAttribute('data-search-hidden');
      });
      if (!needle) {
        setAnyMatch(true);
        return;
      }
      const rows = Array.from(body.querySelectorAll<HTMLElement>(ROW)).filter(
        (row) => !row.parentElement?.closest(ROW)
      );
      let matches = 0;
      rows.forEach((row) => {
        if ((row.textContent ?? '').toLocaleLowerCase().includes(needle)) matches += 1;
        else row.setAttribute('data-search-hidden', '');
      });
      body.querySelectorAll<HTMLElement>(`div:has(> ${ROW})`).forEach((section) => {
        const sectionTitle = section.firstElementChild?.textContent ?? '';
        if (sectionTitle.toLocaleLowerCase().includes(needle)) {
          section.querySelectorAll(':scope > [data-search-hidden]').forEach((row) => {
            row.removeAttribute('data-search-hidden');
            matches += 1;
          });
        } else if (!section.querySelector(`:scope > ${ROW}:not([data-search-hidden])`)) {
          section.setAttribute('data-search-hidden', '');
        }
      });
      setAnyMatch(matches > 0);
    };

    apply();
    if (!needle) return undefined;
    const observer = new MutationObserver(apply);
    observer.observe(body, { childList: true, subtree: true });
    return () => observer.disconnect();
  }, [body, query]);

  return anyMatch;
}

type SettingsShellProps<T> = {
  tabs: SettingsTabItem<T>[];
  activePage: T;
  onSelect: (page: T) => void;
  requestClose: () => void;
  onLogout: () => void;
  children: ReactNode;
};

export function SettingsShell<T>({
  tabs,
  activePage,
  onSelect,
  requestClose,
  onLogout,
  children,
}: SettingsShellProps<T>) {
  const [query, setQuery] = useState('');
  const [body, setBody] = useState<HTMLDivElement | null>(null);
  const anyMatch = useRowFilter(body, query);
  const titleId = useId();

  // Settings opens over the app, so it says it's a dialog and names itself by its title.
  return (
    <div className={css.Shell} role="dialog" aria-modal="true" aria-labelledby={titleId}>
      <div className={css.Bar}>
        <div className={css.BarTop}>
          <Text as="h1" size="H4" className={css.Title} id={titleId}>
            {tr('settings.title', 'Settings')}
          </Text>
          <div className={css.Search}>
            <Icon size="100" src={Icons.Search} />
            <input
              className={css.SearchInput}
              type="search"
              value={query}
              placeholder={tr('settings.search', 'Search')}
              aria-label={tr('settings.search_label', 'Search this tab')}
              onChange={(evt) => setQuery(evt.target.value)}
              onKeyDown={(evt) => {
                if (evt.key === 'Escape' && query) {
                  evt.stopPropagation();
                  setQuery('');
                }
              }}
            />
          </div>
          <TipIconButton
            label={tr('settings.logout', 'Log out')}
            variant="Surface"
            onClick={onLogout}
          >
            <Icon src={Icons.Power} />
          </TipIconButton>
          <TipIconButton
            label={tr('settings.close', 'Close')}
            variant="Surface"
            onClick={requestClose}
          >
            <Icon src={Icons.Cross} />
          </TipIconButton>
        </div>
        <div className={css.Tabs} role="tablist">
          {tabs.map((tab) => (
            <button
              key={tab.name}
              type="button"
              role="tab"
              className={css.Tab}
              aria-selected={tab.page === activePage}
              onClick={() => {
                setQuery('');
                onSelect(tab.page);
              }}
            >
              {tab.name}
            </button>
          ))}
        </div>
      </div>
      {!anyMatch && (
        <Text className={css.Empty} size="T300">
          {tr('settings.no_results', 'Nothing on this tab matches your search.')}
        </Text>
      )}
      <div className={css.Body} ref={setBody}>
        {children}
      </div>
    </div>
  );
}
