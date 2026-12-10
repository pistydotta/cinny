import React, { Children, ReactNode, isValidElement } from 'react';
import { config } from 'folds';
import { ListPanel } from '../forge-theme/ListPanel';
import * as css from './homeOverview.css';

// The items in one bordered panel with a hairline between them, like a settings group.
export function CardList({ children }: { children: ReactNode }) {
  return (
    <ListPanel>
      {Children.toArray(children).map((child, i) => (
        <div key={isValidElement(child) ? child.key ?? i : i} className={css.CardRow}>
          {child}
        </div>
      ))}
    </ListPanel>
  );
}

// A row title a step stronger than its description, so each item's start is easy to find.
export function ItemTitle({ children }: { children: ReactNode }) {
  return <span style={{ fontWeight: config.fontWeight.W500 }}>{children}</span>;
}
