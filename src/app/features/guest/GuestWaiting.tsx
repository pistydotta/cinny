import React, { FormEvent, useEffect, useId, useState } from 'react';
import { Button, Spinner, Text } from 'folds';
import classNames from 'classnames';
import { AuthSubmit } from '../auth-card';
import { FieldError } from '../../pages/auth/FiledError';
import { ApiError } from '../../utils/blazeroomApi';
import { tr } from '../translation/tr';
import { guestApi, guestErrorMessage } from './guestApi';
import { CODE_LENGTH, shortGuestId } from './guestName';
import { GuestTicket, clearGuestTicket, saveGuestTicket } from './guestTicket';
import { GuestCodeField } from './GuestCodeField';
import { LostReason } from './useGuestSignIn';
import * as css from './guest.css';

const ASK_EVERY_MS = 5000;

type GuestWaitingProps = {
  ticket: GuestTicket;
  onLost: (reason: LostReason, userId: string) => void;
};
// The request is with the admins. Once one approves, the ticket's step changes and the page
// signs them in; a code that arrives meanwhile does the same.
export function GuestWaiting({ ticket, onLost }: GuestWaitingProps) {
  const id = useId();
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    let stopped = false;
    let timer = 0;
    const check = async () => {
      // A failed look is nothing: the next one is seconds away.
      const status = await guestApi.status(ticket.ticket).catch(() => undefined);
      if (stopped) return;
      if (status === 'approved' || status === 'active') {
        saveGuestTicket({ ...ticket, step: 'approved' });
        return;
      }
      if (status === 'denied' || status === 'gone') {
        clearGuestTicket();
        onLost(status, ticket.userId);
        return;
      }
      timer = window.setTimeout(check, ASK_EVERY_MS);
    };
    check();
    return () => {
      stopped = true;
      window.clearTimeout(timer);
    };
  }, [ticket, onLost]);

  const run = async (action: () => Promise<void>) => {
    if (busy) return;
    setBusy(true);
    setError('');
    try {
      await action();
    } catch (err) {
      setBusy(false);
      setError(guestErrorMessage(err));
    }
  };

  const handleCode = (event: FormEvent) => {
    event.preventDefault();
    if (code.length < CODE_LENGTH) {
      setError(tr('guest.code_short', 'The code has 4 letters.'));
      return;
    }
    run(async () => {
      const username = shortGuestId(ticket.userId).slice(1);
      try {
        const held = await guestApi.enter(username, code, ticket.ticket);
        saveGuestTicket({ ...held, step: 'approved' });
      } catch (err) {
        // Approved this very second: the next look at the request lets them in.
        if (err instanceof ApiError && err.code === 'user_taken') setBusy(false);
        else throw err;
      }
    });
  };

  return (
    <div className={css.Form}>
      <div className={css.Status} role="status">
        <Spinner size="400" variant="Secondary" />
        <h2 className={css.StatusName}>{tr('guest.waiting.title', 'Request sent')}</h2>
        <p className={css.Hint}>
          {tr('guest.waiting.name', 'You asked to enter as')}{' '}
          <span className={css.Strong}>{shortGuestId(ticket.userId)}</span>
        </p>
      </div>
      <p className={css.Intro}>
        {tr(
          'guest.waiting.body',
          'Now someone who runs blazeroom has to approve it. When they do, this screen opens the app by itself.'
        )}
      </p>
      <p className={css.Notice}>
        {tr(
          'guest.waiting.leave',
          'You can close this and come back later in this same browser. The request lasts 24 hours.'
        )}
      </p>
      <form className={css.Form} onSubmit={handleCode} noValidate>
        <GuestCodeField
          id={`${id}-code`}
          value={code}
          onChange={(next) => {
            setCode(next);
            setError('');
          }}
          hint={tr('guest.waiting.code_hint', 'Got a code in the meantime? Enter right away.')}
        />
        {error && (
          <div role="alert">
            <FieldError message={error} />
          </div>
        )}
        <Button
          type="submit"
          variant="Primary"
          size="400"
          className={classNames(AuthSubmit, css.TouchButton)}
          disabled={busy}
        >
          <Text as="span" size="B400">
            {tr('guest.waiting.use_code', 'Enter with the code')}
          </Text>
        </Button>
      </form>
      <button
        type="button"
        className={css.Quiet}
        disabled={busy}
        onClick={() =>
          run(async () => {
            await guestApi.cancel(ticket.ticket);
            clearGuestTicket();
          })
        }
      >
        {tr('guest.waiting.cancel', 'Cancel the request')}
      </button>
    </div>
  );
}
