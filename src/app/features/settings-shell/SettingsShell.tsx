import React, {
  ReactNode,
  useEffect,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { Text } from 'folds';
import { ArrowLeft, ChevronRight, LogOut, LucideIcon, Search, X } from 'lucide-react';
import { TipIconButton } from '../tooltips/TipIconButton';
import { tr } from '../translation/tr';
import { narrowQuery } from './narrow';
import { LeaveSearchContext } from './SubView';
import { useRowFilter } from './useRowFilter';
import * as css from './settingsShell.css';

export type SettingsSectionItem<T> = {
  page: T;
  name: string;
  icon: LucideIcon;
  // Sections of the same group sit together in the phone's list.
  group: number;
  // A section with a search of its own stays out of the shared one.
  searchable?: boolean;
  element: ReactNode;
};

const useNarrow = (): boolean => {
  const query = useMemo(() => window.matchMedia(narrowQuery), []);
  const [narrow, setNarrow] = useState(query.matches);
  useEffect(() => {
    const update = () => setNarrow(query.matches);
    update();
    query.addEventListener('change', update);
    return () => query.removeEventListener('change', update);
  }, [query]);
  return narrow;
};

type SectionBarProps<T> = {
  sections: SettingsSectionItem<T>[];
  active: T;
  // While searching every section is on show, so none is pressed in.
  searching: boolean;
  onSelect: (page: T) => void;
  id: string;
};

function SectionBar<T>({ sections, active, searching, onSelect, id }: SectionBarProps<T>) {
  const list = useRef<HTMLDivElement>(null);
  return (
    <div className={css.Sections} role="tablist" aria-labelledby={id} ref={list}>
      {sections.map(({ page, name, icon: Symbol }, i) => (
        <button
          key={name}
          id={`${id}-tab-${i}`}
          type="button"
          role="tab"
          className={css.Section}
          aria-selected={!searching && page === active}
          aria-controls={`${id}-panel`}
          tabIndex={page === active ? 0 : -1}
          onClick={() => onSelect(page)}
          onKeyDown={(evt) => {
            const next = new Map([
              ['Home', 0],
              ['End', sections.length - 1],
              ['ArrowLeft', (i + sections.length - 1) % sections.length],
              ['ArrowRight', (i + 1) % sections.length],
            ]).get(evt.key);
            if (next === undefined) return;
            evt.preventDefault();
            list.current?.querySelectorAll('button')[next]?.focus();
          }}
        >
          <Symbol size={20} strokeWidth={1.8} aria-hidden />
          {name}
        </button>
      ))}
    </div>
  );
}

type SectionListProps<T> = {
  sections: SettingsSectionItem<T>[];
  onSelect: (page: T) => void;
  onLogout: () => void;
  id: string;
};

// The phone's first screen: the same sections as rows, like the phone's own settings.
function SectionList<T>({ sections, onSelect, onLogout, id }: SectionListProps<T>) {
  const groups = Array.from(new Set(sections.map((section) => section.group)));
  return (
    <nav className={css.List} aria-labelledby={id}>
      {groups.map((group) => (
        <ul key={group}>
          {sections.map(
            ({ page, name, icon: Symbol, group: own }, i) =>
              own === group && (
                <li key={name}>
                  <button type="button" id={`${id}-tab-${i}`} onClick={() => onSelect(page)}>
                    <Symbol size={20} strokeWidth={1.8} aria-hidden />
                    <span>{name}</span>
                    <ChevronRight size={18} strokeWidth={1.8} aria-hidden />
                  </button>
                </li>
              )
          )}
        </ul>
      ))}
      <ul>
        <li>
          <button type="button" className={css.ListLogout} onClick={onLogout}>
            <LogOut size={20} strokeWidth={1.8} aria-hidden />
            <span>{tr('account_settings.logout', 'Log out')}</span>
          </button>
        </li>
      </ul>
    </nav>
  );
}

type SettingsShellProps<T> = {
  sections: SettingsSectionItem<T>[];
  // Nothing chosen yet: the first section on a computer, the list of sections on a phone.
  active: T | undefined;
  onSelect: (page: T | undefined) => void;
  onLogout: () => void;
  requestClose: () => void;
  // Shown under every section, like the bar that saves what was typed.
  footer?: ReactNode;
  children?: ReactNode;
};

export function SettingsShell<T>({
  sections,
  active,
  onSelect,
  onLogout,
  requestClose,
  footer,
  children,
}: SettingsShellProps<T>) {
  const [query, setQuery] = useState('');
  const [body, setBody] = useState<HTMLDivElement | null>(null);
  const narrow = useNarrow();
  const searching = query.trim() !== '';
  const anyMatch = useRowFilter(body, query);
  const titleId = useId();
  const top = useRef<HTMLDivElement>(null);

  const page = active ?? (narrow ? undefined : sections[0].page);
  const index = sections.findIndex((section) => section.page === page);
  const onPhonePage = narrow && index >= 0 && !searching;

  useLayoutEffect(() => {
    if (body) body.scrollTop = 0;
  }, [body, page, query]);

  // On a phone the row that was tapped is gone once its section opens, and the back button is
  // gone once the list returns, so the focus goes where the reading continues.
  const lastIndex = useRef(-1);
  const moveFocus = useRef(false);
  useEffect(() => {
    if (moveFocus.current && narrow) {
      const target =
        index >= 0
          ? top.current?.querySelector('button')
          : document.getElementById(`${titleId}-tab-${lastIndex.current}`);
      target?.focus();
    }
    moveFocus.current = false;
    if (index >= 0) lastIndex.current = index;
  }, [index, narrow, titleId]);

  const open = (next: T | undefined) => {
    moveFocus.current = true;
    setQuery('');
    onSelect(next);
  };

  // Using a search result chooses its section, so clearing the search lands there.
  const choose = (next: T) => {
    if (searching && !narrow && next !== page) onSelect(next);
  };

  // Settings opens over the app, so it says it's a dialog and names itself by its title.
  return (
    <div className={css.Shell} role="dialog" aria-modal="true" aria-labelledby={titleId}>
      <div className={css.Bar}>
        <div className={css.BarTop} ref={top}>
          {onPhonePage && (
            <TipIconButton
              label={tr('common.back', 'Back')}
              variant="Surface"
              onClick={() => open(undefined)}
            >
              <ArrowLeft size={20} aria-hidden />
            </TipIconButton>
          )}
          <Text as="h1" size="H4" className={css.Title} id={titleId} truncate>
            {onPhonePage ? sections[index].name : tr('settings.title', 'Settings')}
          </Text>
          {!onPhonePage && (
            <div className={css.Search}>
              <Search size={16} strokeWidth={1.8} aria-hidden />
              <input
                className={css.SearchInput}
                type="search"
                value={query}
                placeholder={tr('settings.search_all', 'Search all settings')}
                aria-label={tr('settings.search_all', 'Search all settings')}
                onChange={(evt) => setQuery(evt.target.value)}
                onKeyDown={(evt) => {
                  if (evt.key === 'Escape' && query) {
                    evt.stopPropagation();
                    setQuery('');
                  }
                }}
              />
              {query && (
                <button
                  type="button"
                  className={css.SearchClear}
                  aria-label={tr('settings.search_clear', 'Clear search')}
                  onClick={(evt) => {
                    setQuery('');
                    (evt.currentTarget.previousElementSibling as HTMLElement | null)?.focus();
                  }}
                >
                  <X size={14} strokeWidth={2} aria-hidden />
                </button>
              )}
            </div>
          )}
          <TipIconButton
            label={tr('settings.close', 'Close')}
            variant="Surface"
            onClick={requestClose}
          >
            <X size={20} aria-hidden />
          </TipIconButton>
        </div>
        {!narrow && page !== undefined && (
          <SectionBar
            sections={sections}
            id={titleId}
            active={page}
            searching={searching}
            onSelect={open}
          />
        )}
      </div>
      <div
        id={`${titleId}-panel`}
        role={narrow ? undefined : 'tabpanel'}
        aria-labelledby={narrow || searching || index < 0 ? titleId : `${titleId}-tab-${index}`}
        className={css.Main}
      >
        <div className={css.Body} ref={setBody} data-searching={searching}>
          {!anyMatch && (
            <Text role="status" className={css.Empty} size="T300">
              {tr('settings.no_match', 'No setting matches “{{query}}”.', { query: query.trim() })}
            </Text>
          )}
          {narrow && page === undefined && !searching && (
            <SectionList sections={sections} id={titleId} onSelect={open} onLogout={onLogout} />
          )}
          {/* A search shows every section at once, with its controls ready to use. */}
          {sections.map((section) =>
            (searching ? section.searchable !== false : section.page === page) ? (
              <LeaveSearchContext.Provider
                key={section.name}
                // eslint-disable-next-line react/jsx-no-constructed-context-values
                value={() => {
                  setQuery('');
                  onSelect(section.page);
                }}
              >
                <section
                  className={css.Page}
                  data-settings-section={section.name}
                  aria-label={section.name}
                  onFocusCapture={() => choose(section.page)}
                  onClickCapture={() => choose(section.page)}
                >
                  {searching && <h2 className={css.PageName}>{section.name}</h2>}
                  {section.element}
                </section>
              </LeaveSearchContext.Provider>
            ) : null
          )}
        </div>
      </div>
      {footer}
      {children}
    </div>
  );
}
