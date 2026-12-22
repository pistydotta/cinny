import React, { ReactNode } from 'react';
import * as css from '../settings-shell/settingsShell.css';

type SettingsSectionProps = {
  // Left out when the section's name in the bar already says it.
  title?: string;
  description?: string;
  children: ReactNode;
};
// A group of settings: its heading, then its rows separated by hairlines.
export function SettingsSection({ title, description, children }: SettingsSectionProps) {
  return (
    <div className={css.Group} data-settings-group="">
      {title && <h2 className={css.GroupTitle}>{title}</h2>}
      {description && <p className={css.GroupHint}>{description}</p>}
      {children}
    </div>
  );
}

type SettingsRowProps = {
  // Words the search should also find it by, besides the ones on screen.
  keywords?: string;
  danger?: boolean;
  children: ReactNode;
};
// One setting. It holds a SettingTile, and whatever the setting opens below it.
export function SettingsRow({ keywords, danger, children }: SettingsRowProps) {
  return (
    <div
      className={css.Row}
      data-settings-row={keywords ?? ''}
      data-tone={danger ? 'danger' : undefined}
    >
      {children}
    </div>
  );
}
