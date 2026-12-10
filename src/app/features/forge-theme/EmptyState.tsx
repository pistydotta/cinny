import React, { ReactNode } from 'react';
import { Icon, IconSrc } from 'folds';
import * as css from './pageKit.css';

type EmptyStateProps = {
  icon: IconSrc;
  title: ReactNode;
  // One line saying what will appear here.
  children?: ReactNode;
  // The action that fills it.
  action?: ReactNode;
};

// "Nothing here yet": a centred outline icon, a short title, one line and the action, with no
// box around it (docs/design-direction.md, "Empty states").
export function EmptyState({ icon, title, children, action }: EmptyStateProps) {
  return (
    <div className={css.Empty}>
      <Icon className={css.EmptyIcon} size="600" src={icon} />
      <p className={css.EmptyTitle}>{title}</p>
      {children && <p className={css.EmptyLine}>{children}</p>}
      {action && <div className={css.EmptyAction}>{action}</div>}
    </div>
  );
}
