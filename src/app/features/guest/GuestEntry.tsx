import React, { useCallback, useState } from 'react';
import { Text } from 'folds';
import { Link, useSearchParams } from 'react-router-dom';
import { AuthLinks } from '../auth-card';
import { useAuthServer } from '../../hooks/useAuthServer';
import { getLoginPath } from '../../pages/pathUtils';
import { tr } from '../translation/tr';
import { shortGuestId } from './guestName';
import { useGuestTicket } from './guestTicket';
import { GuestForm } from './GuestForm';
import { GuestOpening, GuestReturn } from './GuestReturn';
import { GuestWaiting } from './GuestWaiting';
import { LostReason, useGuestSignIn } from './useGuestSignIn';
import * as css from './guest.css';

const lostMessage = (reason: LostReason, userId: string): string => {
  const name = shortGuestId(userId);
  if (reason === 'denied') {
    return tr(
      'guest.lost.denied',
      'Your request to enter as {{name}} was refused. If it was a mistake, talk to whoever invited you and ask for a code.',
      { name }
    );
  }
  if (reason === 'user_taken') {
    return tr(
      'guest.lost.user_taken',
      'Someone signed up as {{name}} in the meantime. Pick another name.',
      { name }
    );
  }
  return tr(
    'guest.lost.gone',
    'The guest {{name}} no longer exists: it went 24 hours without use, or an admin removed it. You can enter again, with the same name if nobody took it.',
    { name }
  );
};

// The guest page: what it shows depends only on the ticket this browser holds.
export function GuestEntry() {
  const server = useAuthServer();
  const ticket = useGuestTicket();
  const [searchParams] = useSearchParams();
  const [lost, setLost] = useState('');
  const handleLost = useCallback(
    (reason: LostReason, userId: string) => setLost(lostMessage(reason, userId)),
    []
  );
  const entry = useGuestSignIn(handleLost);

  return (
    <div className={css.Form}>
      {!ticket && lost && (
        <p className={css.Notice} role="alert" style={{ margin: 0 }}>
          {lost}
        </p>
      )}
      {!ticket && <GuestForm linkedCode={searchParams.get('code') ?? ''} />}
      {ticket?.step === 'waiting' && <GuestWaiting ticket={ticket} onLost={handleLost} />}
      {ticket?.step === 'approved' && <GuestOpening ticket={ticket} entry={entry} />}
      {ticket?.step === 'entered' && (
        <GuestReturn ticket={ticket} entry={entry} onLost={handleLost} />
      )}
      <Text align="Center" size="T200" className={AuthLinks}>
        <Link to={getLoginPath(server)} className={css.Back}>
          {tr('guest.have_account', 'I have an account: log in')}
        </Link>
      </Text>
    </div>
  );
}
