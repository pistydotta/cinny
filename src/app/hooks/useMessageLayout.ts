import { useMemo } from 'react';
import { tr } from '../features/translation/tr';
import { MessageLayout } from '../state/settings';

export type MessageLayoutItem = {
  name: string;
  layout: MessageLayout;
};

export const useMessageLayoutItems = (): MessageLayoutItem[] =>
  useMemo(
    () => [
      {
        layout: MessageLayout.Modern,
        name: tr('settings.modern', 'Modern'),
      },
      {
        layout: MessageLayout.Compact,
        name: tr('settings.compact', 'Compact'),
      },
      {
        layout: MessageLayout.Bubble,
        name: tr('settings.bubble', 'Bubble'),
      },
    ],
    []
  );
