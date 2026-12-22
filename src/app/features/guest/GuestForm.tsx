import React, { FormEvent, useId, useState } from 'react';
import { Button, Input, Spinner, Text } from 'folds';
import classNames from 'classnames';
import { AuthField, AuthSubmit } from '../auth-card';
import { Segmented } from '../forge-theme/Segmented';
import { FieldError } from '../../pages/auth/FiledError';
import { tr } from '../translation/tr';
import { CODE_MINUTES, MESSAGE_MAX, guestApi, guestErrorMessage } from './guestApi';
import { CODE_LENGTH, cleanCode, guestNameProblem, guestSlug } from './guestName';
import { saveGuestTicket } from './guestTicket';
import { GuestCodeField } from './GuestCodeField';
import { GuestRules } from './GuestRules';
import * as css from './guest.css';

type Way = 'code' | 'ask';

const nameError = (slug: string): string | undefined => {
  const problem = guestNameProblem(slug);
  if (problem === 'short') {
    return tr('guest.name_short', 'Use at least 2 letters or numbers in the name.');
  }
  if (problem === 'start') return tr('guest.name_start', 'The name has to start with a letter.');
  return undefined;
};

// Picking a name, then a code or a request. Saving the ticket moves the page on (GuestEntry).
export function GuestForm({ linkedCode }: { linkedCode: string }) {
  const id = useId();
  const [way, setWay] = useState<Way>('code');
  const [name, setName] = useState('');
  const [code, setCode] = useState(() => cleanCode(linkedCode));
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const slug = guestSlug(name);

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    if (busy) return;
    const problem =
      nameError(slug) ??
      (way === 'code' && code.length < CODE_LENGTH
        ? tr('guest.code_short', 'The code has 4 letters.')
        : undefined);
    if (problem) {
      setError(problem);
      return;
    }
    setBusy(true);
    setError('');
    try {
      const held =
        way === 'code'
          ? await guestApi.enter(slug, code)
          : await guestApi.ask(slug, message.trim());
      saveGuestTicket({ ...held, step: way === 'code' ? 'approved' : 'waiting' });
    } catch (err) {
      setBusy(false);
      setError(guestErrorMessage(err));
    }
  };

  return (
    <form className={css.Form} onSubmit={handleSubmit} noValidate>
      <p className={css.Intro}>
        {tr('guest.intro', 'No account and no password: just pick a name.')}
      </p>
      <div className={css.Ways}>
        <Segmented<Way>
          label={tr('guest.how', 'How to enter')}
          options={[
            { value: 'code', name: tr('guest.with_code', 'I have a code') },
            { value: 'ask', name: tr('guest.ask', 'Ask to enter') },
          ]}
          value={way}
          disabled={busy}
          onChange={(next) => {
            setWay(next);
            setError('');
          }}
        />
      </div>

      <div className={css.Field}>
        <label className={css.FieldLabel} htmlFor={`${id}-name`}>
          {tr('guest.name', 'Your name here')}
        </label>
        <Input
          id={`${id}-name`}
          value={name}
          onChange={(event: React.ChangeEvent<HTMLInputElement>) => {
            setName(event.target.value);
            setError('');
          }}
          placeholder={tr('guest.name_example', 'e.g. ana')}
          className={classNames(AuthField, css.Touch)}
          variant="Background"
          size="400"
          maxLength={40}
          outlined
          required
          autoComplete="off"
          autoCapitalize="none"
          spellCheck={false}
          aria-describedby={`${id}-name-hint`}
        />
        <p id={`${id}-name-hint`} className={css.Hint}>
          {slug ? (
            <>
              {tr('guest.name_result', 'You will be')} <span className={css.Strong}>@{slug}</span>
            </>
          ) : (
            tr('guest.name_hint', 'This is how the others will see you.')
          )}
        </p>
      </div>

      {way === 'code' ? (
        <GuestCodeField
          id={`${id}-code`}
          value={code}
          onChange={(next) => {
            setCode(next);
            setError('');
          }}
          hint={tr(
            'guest.code_hint',
            'Ask whoever invited you. Each code lasts {{n}} minutes. No code? Use "Ask to enter".',
            { n: CODE_MINUTES }
          )}
        />
      ) : (
        <div className={css.Field}>
          <label className={css.FieldLabel} htmlFor={`${id}-message`}>
            {tr('guest.message', 'Who are you? (optional)')}
          </label>
          <Input
            id={`${id}-message`}
            value={message}
            onChange={(event: React.ChangeEvent<HTMLInputElement>) =>
              setMessage(event.target.value)
            }
            placeholder={tr('guest.message_example', "e.g. Ana's cousin, came for the poker")}
            className={classNames(AuthField, css.Touch)}
            variant="Background"
            size="400"
            maxLength={MESSAGE_MAX}
            outlined
            autoComplete="off"
            aria-describedby={`${id}-message-hint`}
          />
          <p id={`${id}-message-hint`} className={css.Hint}>
            {tr(
              'guest.message_hint',
              'The person who runs blazeroom reads this and decides. You wait on the next screen.'
            )}
          </p>
        </div>
      )}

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
        before={busy ? <Spinner size="200" variant="Primary" fill="Solid" /> : undefined}
      >
        <Text as="span" size="B400">
          {way === 'code'
            ? tr('guest.submit', 'Enter as a guest')
            : tr('guest.submit_ask', 'Ask to enter')}
        </Text>
      </Button>
      <GuestRules />
    </form>
  );
}
