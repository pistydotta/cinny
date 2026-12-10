import React, { ReactNode } from 'react';
import classNames from 'classnames';
import { Icon, IconButton, Icons } from 'folds';
import { ScreenSize, useScreenSizeContext } from '../../hooks/useScreenSize';
import { tr } from '../translation/tr';
import * as css from './pageKit.css';

type PageHeaderProps = {
  title: ReactNode;
  // The page's tabs (PageTabs), on the left of the toolbar.
  tabs?: ReactNode;
  // The page's main action, on the right of the toolbar.
  action?: ReactNode;
  // On phones a page replaces the nav, so it needs its own way back.
  onBack?: () => void;
  className?: string;
};

// Every page's top: a big title on the left and under it a toolbar with the page's tabs and its
// main action, over a hairline (docs/design-direction.md, "Page headers").
export function PageHeader({ title, tabs, action, onBack, className }: PageHeaderProps) {
  const screenSize = useScreenSizeContext();
  const showBack = onBack && screenSize === ScreenSize.Mobile;

  return (
    <header className={classNames(css.Header, className)}>
      <div className={css.TitleRow}>
        {showBack && (
          <IconButton
            size="300"
            radii="300"
            aria-label={tr('common.back', 'Back')}
            onClick={onBack}
          >
            <Icon src={Icons.ArrowLeft} />
          </IconButton>
        )}
        <h1 className={css.Title}>{title}</h1>
      </div>
      <div className={classNames(css.Toolbar, !tabs && !action && css.ToolbarBare)}>
        {tabs}
        {action && <div className={css.ToolbarEnd}>{action}</div>}
      </div>
    </header>
  );
}

export function PageTabs({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className={css.Tabs} role="tablist" aria-label={label}>
      {children}
    </div>
  );
}

type PageTabProps = {
  selected: boolean;
  onClick: () => void;
  count?: number;
  children: ReactNode;
};
export function PageTab({ selected, onClick, count, children }: PageTabProps) {
  return (
    <button type="button" role="tab" aria-selected={selected} className={css.Tab} onClick={onClick}>
      {children}
      {count !== undefined && count > 0 && <span className={css.TabCount}>{count}</span>}
    </button>
  );
}
