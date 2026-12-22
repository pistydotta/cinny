import React, { FormEvent, useId, useState } from 'react';
import { Box, Button, Spinner, Text, color } from 'folds';
import { PasswordInput } from '../../components/password-input';
import { SettingTile } from '../../components/setting-tile';
import { useToast } from '../../components/toast';
import { useMatrixClient } from '../../hooks/useMatrixClient';
import { ForgeDialog } from '../forge-theme/ForgeDialog';
import { tr } from '../translation/tr';
import { ApiError } from '../../utils/blazeroomApi';
import { GUEST_PASSWORD_MIN, guestErrorMessage, registerGuest } from './guestApi';
import { shortGuestId } from './guestName';
import { clearGuestTicket } from './guestTicket';
import * as css from './guest.css';

// Turns the guest into an ordinary account: the same one, now with a password.
export function GuestPasswordDialog({ onClose }: { onClose: () => void }) {
  const mx = useMatrixClient();
  const toast = useToast();
  const id = useId();
  const [password, setPassword] = useState('');
  const [again, setAgain] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const name = shortGuestId(mx.getSafeUserId());

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    if (busy) return;
    if (password.length < GUEST_PASSWORD_MIN) {
      setError(guestErrorMessage(new ApiError('weak_password', 400)));
      return;
    }
    if (password !== again) {
      setError(tr('account_settings.mismatch', 'The passwords do not match.'));
      return;
    }
    setBusy(true);
    setError('');
    try {
      await registerGuest(() => mx.getAccessToken(), password);
      toast(
        tr('guest.password.done', 'Done! From now on, log in with {{name}} and your password.', {
          name,
        })
      );
      onClose();
      clearGuestTicket();
    } catch (err) {
      setBusy(false);
      setError(guestErrorMessage(err));
    }
  };

  return (
    <ForgeDialog
      title={tr('guest.password.title', 'Make a password and stay')}
      onClose={() => !busy && onClose()}
    >
      <form className={css.Form} onSubmit={handleSubmit} noValidate>
        <Text size="T300">
          {tr(
            'guest.password.body',
            'You stop being a guest and {{name}} is yours for good: the account is no longer deleted after 24 hours. Your chats, games and friends stay as they are.',
            { name }
          )}
        </Text>
        {/* So the browser's password manager saves the name with the password. */}
        <input type="hidden" name="username" autoComplete="username" value={name.slice(1)} />
        <div className={css.Field}>
          <label className={css.FieldLabel} htmlFor={`${id}-password`}>
            {tr('guest.password.new', 'Password')}
          </label>
          <PasswordInput
            id={`${id}-password`}
            data-initial-focus
            value={password}
            onChange={(event: React.ChangeEvent<HTMLInputElement>) => {
              setPassword(event.target.value);
              setError('');
            }}
            className={css.Touch}
            autoComplete="new-password"
            size="400"
            variant="Secondary"
            radii="300"
            readOnly={busy}
            aria-describedby={`${id}-hint`}
          />
          <p id={`${id}-hint`} className={css.Hint}>
            {tr(
              'guest.password.hint',
              'At least {{n}} characters. Make one just for here, and keep it somewhere safe.',
              { n: GUEST_PASSWORD_MIN }
            )}
          </p>
        </div>
        <div className={css.Field}>
          <label className={css.FieldLabel} htmlFor={`${id}-again`}>
            {tr('guest.password.again', 'Type the password again')}
          </label>
          <PasswordInput
            id={`${id}-again`}
            value={again}
            onChange={(event: React.ChangeEvent<HTMLInputElement>) => {
              setAgain(event.target.value);
              setError('');
            }}
            className={css.Touch}
            autoComplete="new-password"
            size="400"
            variant="Secondary"
            radii="300"
            readOnly={busy}
          />
        </div>
        {error && (
          <Text role="alert" size="T200" style={{ color: color.Critical.Main }}>
            <b>{error}</b>
          </Text>
        )}
        <Box gap="200" justifyContent="End" wrap="Wrap">
          <Button
            type="button"
            className={css.Touch}
            variant="Secondary"
            fill="Soft"
            outlined
            disabled={busy}
            onClick={onClose}
          >
            <Text size="B400">{tr('common.later', 'Later')}</Text>
          </Button>
          <Button
            type="submit"
            className={css.Touch}
            variant="Primary"
            fill="Solid"
            disabled={busy}
            before={busy ? <Spinner size="200" variant="Primary" fill="Solid" /> : undefined}
          >
            <Text size="B400">{tr('guest.password.create', 'Make password')}</Text>
          </Button>
        </Box>
      </form>
    </ForgeDialog>
  );
}

// "You are a guest", with the way out of it: the welcome card on Visão geral and
// Settings > Account.
export function GuestTile({ title }: { title: React.ReactNode }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <SettingTile
        title={title}
        description={tr(
          'guest.tile.body',
          'Your name is kept for 24 hours, counted again every time you use blazeroom. After that the account is deleted. Make a password to keep the name, the chats and everything else.'
        )}
        after={
          <Button
            size="300"
            radii="300"
            variant="Primary"
            fill="Solid"
            onClick={() => setOpen(true)}
          >
            <Text size="B300">{tr('guest.password.create', 'Make password')}</Text>
          </Button>
        }
      />
      {open && <GuestPasswordDialog onClose={() => setOpen(false)} />}
    </>
  );
}
