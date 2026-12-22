import React, { useEffect, useRef, useState } from 'react';
import { Button, Spinner, Text } from 'folds';
import classNames from 'classnames';
import { AuthSecondary, AuthSubmit } from '../auth-card';
import { FieldError } from '../../pages/auth/FiledError';
import { tr } from '../translation/tr';
import { guestApi } from './guestApi';
import { shortGuestId } from './guestName';
import { GuestTicket, clearGuestTicket } from './guestTicket';
import { GuestRules } from './GuestRules';
import { GuestSignIn, LostReason } from './useGuestSignIn';
import * as css from './guest.css';

type GuestOpeningProps = { ticket: GuestTicket; entry: GuestSignIn };

// Let in and not signed in yet: goes ahead alone, and stays here only if something failed.
export function GuestOpening({ ticket, entry }: GuestOpeningProps) {
  const { signIn, busy, error } = entry;
  const started = useRef(false);
  useEffect(() => {
    if (started.current) return;
    started.current = true;
    signIn(ticket);
  }, [signIn, ticket]);

  return (
    <div className={css.Form}>
      <div className={css.Status} role="status">
        {!error && <Spinner size="400" variant="Secondary" />}
        <h2 className={css.StatusName}>
          {error
            ? tr('guest.opening.failed', "You're allowed in, but it didn't open")
            : tr('guest.opening.title', 'Opening blazeroom...')}
        </h2>
        <p className={css.Hint}>{shortGuestId(ticket.userId)}</p>
      </div>
      {error && (
        <>
          <div role="alert">
            <FieldError message={error} />
          </div>
          <Button
            type="button"
            variant="Primary"
            size="400"
            className={classNames(AuthSubmit, css.TouchButton)}
            disabled={busy}
            onClick={() => signIn(ticket)}
          >
            <Text as="span" size="B400">
              {tr('common.try_again', 'Try again')}
            </Text>
          </Button>
        </>
      )}
    </div>
  );
}

type GuestReturnProps = GuestOpeningProps & {
  onLost: (reason: LostReason, userId: string) => void;
};
// Back after logging out: the browser still has the ticket.
export function GuestReturn({ ticket, entry, onLost }: GuestReturnProps) {
  const { signIn, busy, error } = entry;
  const [leaving, setLeaving] = useState(false);
  const name = shortGuestId(ticket.userId);

  useEffect(() => {
    let current = true;
    guestApi
      .status(ticket.ticket)
      .then((status) => {
        if (!current || status !== 'gone') return;
        clearGuestTicket();
        onLost('gone', ticket.userId);
      })
      // The button says what is wrong, if it still is.
      .catch(() => undefined);
    return () => {
      current = false;
    };
  }, [ticket, onLost]);

  if (leaving) {
    return (
      <div className={css.Form}>
        <div className={css.Status}>
          <h2 className={css.StatusName}>
            {tr('guest.leave.title', 'Let go of {{name}}?', { name })}
          </h2>
        </div>
        <p className={css.Intro}>
          {tr(
            'guest.leave.body',
            'You will not be able to come back to this account: it has no password, and only this browser can open it. It is deleted after 24 hours without use.'
          )}
        </p>
        <div className={css.Stack}>
          <Button
            type="button"
            variant="Critical"
            size="400"
            className={classNames(css.TouchButton, css.Pill)}
            onClick={() => clearGuestTicket()}
          >
            <Text as="span" size="B400">
              {tr('guest.leave.confirm', 'Let go and use another name')}
            </Text>
          </Button>
          <button
            type="button"
            className={classNames(AuthSecondary, css.TouchButton)}
            onClick={() => setLeaving(false)}
          >
            {tr('guest.leave.keep', 'Keep {{name}}', { name })}
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className={css.Form}>
      <div className={css.Status}>
        <h2 className={css.StatusName}>{tr('guest.return.title', 'Welcome back!')}</h2>
        <p className={css.Hint}>
          {tr(
            'guest.return.body',
            'Your guest name is still kept in this browser. Entering starts the 24 hours again.'
          )}
        </p>
      </div>
      {error && (
        <div role="alert">
          <FieldError message={error} />
        </div>
      )}
      <div className={css.Stack}>
        <Button
          type="button"
          variant="Primary"
          size="400"
          className={classNames(AuthSubmit, css.TouchButton)}
          disabled={busy}
          before={busy ? <Spinner size="200" variant="Primary" fill="Solid" /> : undefined}
          onClick={() => signIn(ticket)}
        >
          <Text as="span" size="B400">
            {tr('guest.entry.continue', 'Continue as {{name}}', { name })}
          </Text>
        </Button>
        <button
          type="button"
          className={css.Quiet}
          disabled={busy}
          onClick={() => setLeaving(true)}
        >
          {tr('guest.return.other', 'Use another name')}
        </button>
      </div>
      <GuestRules />
    </div>
  );
}
