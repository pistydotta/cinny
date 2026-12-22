import React from 'react';
import { Icon, IconSrc, Icons } from 'folds';
import { tr } from '../translation/tr';
import * as css from './guest.css';

function Rule({ icon, children }: { icon: IconSrc; children: React.ReactNode }) {
  return (
    <li className={css.Rule}>
      <Icon size="100" src={icon} />
      <span>{children}</span>
    </li>
  );
}

// Shown before they enter, not in fine print after: the account can be deleted.
export function GuestRules() {
  return (
    <ul className={css.Rules} aria-label={tr('guest.rules.label', 'How it works for guests')}>
      <Rule icon={Icons.Clock}>
        {tr(
          'guest.rules.reserved',
          'Your name is kept for 24 hours, counted again every time you use blazeroom.'
        )}
      </Rule>
      <Rule icon={Icons.Delete}>
        {tr(
          'guest.rules.deleted',
          'After 24 hours without use, the account is deleted and the name is free again.'
        )}
      </Rule>
      <Rule icon={Icons.Lock}>
        {tr(
          'guest.rules.keep',
          'Want to stay? Make a password once inside and keep the name, the chats and the rest.'
        )}
      </Rule>
    </ul>
  );
}
