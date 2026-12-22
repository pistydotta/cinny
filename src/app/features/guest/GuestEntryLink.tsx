import React from 'react';
import { Link } from 'react-router-dom';
import classNames from 'classnames';
import { AuthSecondary } from '../auth-card';
import { getGuestPath } from '../../pages/pathUtils';
import { tr } from '../translation/tr';
import { shortGuestId } from './guestName';
import { useGuestTicket } from './guestTicket';
import * as css from './guest.css';

// What the guest button says: someone who already has a name goes back to it.
export const useGuestEntryLabel = (): string => {
  const ticket = useGuestTicket();
  if (ticket?.step === 'entered') {
    return tr('guest.entry.continue', 'Continue as {{name}}', {
      name: shortGuestId(ticket.userId),
    });
  }
  return ticket
    ? tr('guest.entry.pending', 'See my request to enter')
    : tr('guest.entry.button', 'Enter as a guest');
};

export function GuestEntryLink({ server }: { server: string }) {
  const label = useGuestEntryLabel();
  const kept = useGuestTicket()?.step === 'entered';
  return (
    <div className={css.Entry}>
      <Link to={getGuestPath(server)} className={classNames(AuthSecondary, css.TouchButton)}>
        {label}
      </Link>
      <p className={css.EntryHint}>
        {kept
          ? tr('guest.entry.kept_hint', 'Your guest name is kept in this browser.')
          : tr('guest.entry.hint', 'No password: just a name and a 4-letter code.')}
      </p>
    </div>
  );
}
