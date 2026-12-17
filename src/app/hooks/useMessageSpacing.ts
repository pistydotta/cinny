import { useMemo } from 'react';
import { tr } from '../features/translation/tr';
import { MessageSpacing } from '../state/settings';

export type MessageSpacingItem = {
  name: string;
  spacing: MessageSpacing;
};

export const useMessageSpacingItems = (): MessageSpacingItem[] =>
  useMemo(
    () => [
      {
        spacing: '0',
        name: tr('settings.spacing_none', 'None'),
      },
      {
        spacing: '100',
        name: tr('settings.spacing_xxs', 'Ultra Small'),
      },
      {
        spacing: '200',
        name: tr('settings.spacing_xs', 'Extra Small'),
      },
      {
        spacing: '300',
        name: tr('settings.spacing_sm', 'Small'),
      },
      {
        spacing: '400',
        name: tr('settings.spacing_normal', 'Normal'),
      },
      {
        spacing: '500',
        name: tr('settings.spacing_lg', 'Large'),
      },
    ],
    []
  );
