import React, { ReactNode } from 'react';
import classNames from 'classnames';
import { as } from 'folds';
import * as css from './pageKit.css';

// Lists of things (rooms, friends, links): one bordered panel, compact rows split by hairlines.
// Rows are plain elements, so a list can make them links, buttons or drag sources.
export const ListPanel = as<'div'>(({ as: AsElement = 'div', className, ...props }, ref) => (
  <AsElement className={classNames(css.Panel, className)} {...props} ref={ref} />
));

export const ListRow = as<'div', { interactive?: boolean }>(
  ({ as: AsElement = 'div', className, interactive, ...props }, ref) => (
    <AsElement
      className={classNames(css.Row, interactive && css.RowAction, className)}
      {...props}
      ref={ref}
    />
  )
);

// A small caps label over a list: "ONLINE · 3".
export function ListSection({ label, children }: { label: ReactNode; children: ReactNode }) {
  return (
    <section className={css.Section}>
      <h2 className={css.SectionLabel}>{label}</h2>
      {children}
    </section>
  );
}
