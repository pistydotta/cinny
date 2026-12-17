import React, { ReactNode, useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import { Icon, Icons, Text } from 'folds';
import { Search, X } from 'lucide-react';
import { TipIconButton } from '../tooltips/TipIconButton';
import { tr } from '../translation/tr';
import * as css from './settingsShell.css';

export type SettingsTabItem<T> = {
  page: T;
  name: string;
};

const normalize = (value: string) =>
  value.normalize('NFD').replace(/\p{M}/gu, '').toLocaleLowerCase();

const ROW = `:is(${css.rowSelector}, [data-settings-row])`;

// Hides the rows of the open tab that don't mention the query, and any section left empty.
// It works on what is on screen, so it also catches rows a page loads later.
function useRowFilter(body: HTMLElement | null, query: string): boolean {
  const [anyMatch, setAnyMatch] = useState(true);

  useEffect(() => {
    if (!body) return undefined;
    const needle = normalize(query.trim());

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
        if (normalize(`${row.textContent} ${row.dataset.settingsRow ?? ''}`).includes(needle))
          matches += 1;
        else row.setAttribute('data-search-hidden', '');
      });
      body
        .querySelectorAll<HTMLElement>(`div:has(> ${ROW}):not(${ROW}):not(${ROW} *)`)
        .forEach((section) => {
          const sectionTitle =
            section.querySelector(':scope > h2, :scope > div:not([data-settings-row]) h2')
              ?.textContent ?? '';
          if (normalize(sectionTitle).includes(needle)) {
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

type TabsProps<T> = {
  tabs: SettingsTabItem<T>[];
  activePage: T;
  onSelect: (page: T) => void;
  id: string;
};

function Tabs<T>({ tabs, activePage, onSelect, id }: TabsProps<T>) {
  const list = useRef<HTMLDivElement>(null);
  const [edges, setEdges] = useState({ left: false, right: false });

  useLayoutEffect(() => {
    const el = list.current;
    if (!el) return undefined;
    const measure = () => {
      const overflow = el.scrollWidth > (el.parentElement?.clientWidth ?? el.clientWidth) + 1;
      const left = overflow && el.scrollLeft > 1;
      const right = overflow && el.scrollWidth - el.clientWidth - el.scrollLeft > 1;
      setEdges((prev) => (prev.left === left && prev.right === right ? prev : { left, right }));
    };
    const reveal = () => {
      el.querySelector('[aria-selected=true]')?.scrollIntoView({
        block: 'nearest',
        inline: 'nearest',
      });
      measure();
    };
    const wheel = (event: WheelEvent) => {
      if (event.ctrlKey || event.shiftKey || event.deltaX || !event.deltaY) return;
      const before = el.scrollLeft;
      el.scrollLeft += event.deltaY * (event.deltaMode === 1 ? 16 : 1);
      if (before !== el.scrollLeft) event.preventDefault();
    };
    reveal();
    const observer = new ResizeObserver(reveal);
    observer.observe(el);
    Array.from(el.children).forEach((child) => observer.observe(child));
    el.addEventListener('scroll', measure);
    el.addEventListener('wheel', wheel, { passive: false });
    return () => {
      observer.disconnect();
      el.removeEventListener('scroll', measure);
      el.removeEventListener('wheel', wheel);
    };
  }, [activePage, tabs]);

  const scroll = (direction: number) => {
    const el = list.current;
    if (el) el.scrollBy({ left: direction * el.clientWidth * 0.75 });
  };

  return (
    <div className={css.TabBar}>
      <div className={css.Tabs} role="tablist" aria-labelledby={id} ref={list}>
        {tabs.map((tab, i) => (
          <button
            key={tab.name}
            id={`${id}-tab-${i}`}
            type="button"
            role="tab"
            className={css.Tab}
            aria-selected={tab.page === activePage}
            aria-controls={`${id}-panel`}
            tabIndex={tab.page === activePage ? 0 : -1}
            onClick={() => onSelect(tab.page)}
            onKeyDown={(evt) => {
              const next = new Map([
                ['Home', 0],
                ['End', tabs.length - 1],
                ['ArrowLeft', (i + tabs.length - 1) % tabs.length],
                ['ArrowRight', (i + 1) % tabs.length],
              ]).get(evt.key);
              if (next === undefined) return;
              evt.preventDefault();
              list.current?.querySelectorAll('button')[next]?.focus();
            }}
          >
            {tab.name}
          </button>
        ))}
      </div>
      {(edges.left || edges.right) && (
        <div className={css.Arrows}>
          <button
            type="button"
            className={css.Arrow}
            aria-label={tr('settings.previous', 'Scroll tabs left')}
            disabled={!edges.left}
            onClick={() => scroll(-1)}
          >
            <Icon src={Icons.ChevronLeft} size="200" />
          </button>
          <button
            type="button"
            className={css.Arrow}
            aria-label={tr('settings.next', 'Scroll tabs right')}
            disabled={!edges.right}
            onClick={() => scroll(1)}
          >
            <Icon src={Icons.ChevronRight} size="200" />
          </button>
        </div>
      )}
    </div>
  );
}

type SettingsShellProps<T> = {
  tabs: SettingsTabItem<T>[];
  activePage: T;
  onSelect: (page: T) => void;
  requestClose: () => void;
  searchable: boolean;
  children: ReactNode;
};

export function SettingsShell<T>({
  tabs,
  activePage,
  onSelect,
  requestClose,
  searchable,
  children,
}: SettingsShellProps<T>) {
  const [query, setQuery] = useState('');
  const [body, setBody] = useState<HTMLDivElement | null>(null);
  const anyMatch = useRowFilter(body, searchable ? query : '');
  const titleId = useId();

  // Settings opens over the app, so it says it's a dialog and names itself by its title.
  return (
    <div className={css.Shell} role="dialog" aria-modal="true" aria-labelledby={titleId}>
      <div className={css.Bar}>
        <div className={css.BarTop}>
          <Text as="h1" size="H4" className={css.Title} id={titleId}>
            {tr('settings.title', 'Settings')}
          </Text>
          {searchable && (
            <div className={css.Search}>
              <Search size="1.5em" strokeWidth={1.8} aria-hidden />
              <input
                className={css.SearchInput}
                type="search"
                value={query}
                placeholder={tr('settings.search_label', 'Search this tab')}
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
          )}
          <TipIconButton
            label={tr('settings.close', 'Close')}
            variant="Surface"
            onClick={requestClose}
          >
            <X size={26} aria-hidden />
          </TipIconButton>
        </div>
        <Tabs
          tabs={tabs}
          id={titleId}
          activePage={activePage}
          onSelect={(page) => {
            setQuery('');
            onSelect(page);
          }}
        />
      </div>
      {!anyMatch && (
        <Text role="status" className={css.Empty} size="T300">
          {tr('settings.no_results', 'Nothing on this tab matches your search.')}
        </Text>
      )}
      <div
        id={`${titleId}-panel`}
        role="tabpanel"
        aria-labelledby={`${titleId}-tab-${tabs.findIndex((tab) => tab.page === activePage)}`}
        className={css.Body}
        ref={setBody}
      >
        {children}
      </div>
    </div>
  );
}
