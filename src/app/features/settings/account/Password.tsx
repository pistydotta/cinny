import React, { FormEventHandler, useCallback, useEffect, useRef, useState } from 'react';
import { Box, Button, Spinner, Text, color } from 'folds';
import { KeyRound } from 'lucide-react';
import * as css from './account.css';
import { PasswordInput } from '../../../components/password-input';
import { ConfirmPasswordMatch } from '../../../components/ConfirmPasswordMatch';
import { useMatrixClient } from '../../../hooks/useMatrixClient';
import { useCapabilities } from '../../../hooks/useCapabilities';
import { AsyncStatus, useAsyncCallback } from '../../../hooks/useAsyncCallback';
import { useAlive } from '../../../hooks/useAlive';
import { changePassword, changePasswordErrorMessage } from './changePassword';
import { tr } from '../../translation/tr';

type PasswordForm = HTMLFormElement & {
  currentPasswordInput: HTMLInputElement;
  passwordInput: HTMLInputElement;
  confirmPasswordInput: HTMLInputElement;
};

function ChangePassword({ onCancel }: { onCancel: () => void }) {
  const mx = useMatrixClient();
  const alive = useAlive();
  const current = useRef<HTMLInputElement>(null);
  useEffect(() => {
    current.current?.focus();
  }, []);

  const [changeState, change] = useAsyncCallback<unknown, unknown, [string, string]>(
    useCallback(
      (currentPassword: string, newPassword: string) =>
        changePassword(mx, currentPassword, newPassword),
      [mx]
    )
  );
  const changing = changeState.status === AsyncStatus.Loading;

  const handleSubmit: FormEventHandler<HTMLFormElement> = (evt) => {
    evt.preventDefault();
    if (changing) return;

    const form = evt.currentTarget as PasswordForm;
    const currentPassword = form.currentPasswordInput.value;
    const newPassword = form.passwordInput.value;
    if (!currentPassword || !newPassword) return;
    if (newPassword !== form.confirmPasswordInput.value) return;

    // A failure is shown from changeState.
    change(currentPassword, newPassword)
      .then(() => {
        if (alive()) form.reset();
      })
      .catch(() => undefined);
  };

  return (
    <Box
      className={css.PasswordForm}
      as="form"
      onSubmit={handleSubmit}
      direction="Column"
      gap="300"
    >
      <Box direction="Column" gap="100">
        <Text size="L400">{tr('account_settings.current_password', 'Current Password')}</Text>
        <PasswordInput
          ref={current}
          aria-label={tr('account_settings.current_password', 'Current Password')}
          name="currentPasswordInput"
          autoComplete="current-password"
          size="400"
          variant="Secondary"
          radii="300"
          required
          readOnly={changing}
        />
      </Box>
      <ConfirmPasswordMatch initialValue>
        {(match, doMatch, passRef, confPassRef) => (
          <>
            <Box direction="Column" gap="100">
              <Text size="L400">{tr('account_settings.new_password', 'New Password')}</Text>
              <PasswordInput
                ref={passRef}
                aria-label={tr('account_settings.new_password', 'New Password')}
                name="passwordInput"
                autoComplete="new-password"
                size="400"
                variant="Secondary"
                radii="300"
                required
                onChange={doMatch}
                readOnly={changing}
              />
            </Box>
            <Box direction="Column" gap="100">
              <Text size="L400">
                {tr('account_settings.confirm_password', 'Confirm New Password')}
              </Text>
              <PasswordInput
                ref={confPassRef}
                style={{ color: match ? undefined : color.Critical.Main }}
                aria-label={tr('account_settings.confirm_password', 'Confirm New Password')}
                aria-invalid={!match}
                name="confirmPasswordInput"
                autoComplete="new-password"
                size="400"
                variant="Secondary"
                radii="300"
                required
                onChange={doMatch}
                readOnly={changing}
              />
              {!match && (
                <Text role="alert" size="T200" style={{ color: color.Critical.Main }}>
                  {tr('account_settings.mismatch', 'The passwords do not match.')}
                </Text>
              )}
            </Box>
          </>
        )}
      </ConfirmPasswordMatch>
      <Box gap="200" alignItems="Center" justifyContent="End" wrap="Wrap">
        <Button
          type="button"
          variant="Secondary"
          fill="None"
          disabled={changing}
          onClick={onCancel}
        >
          <Text size="B400">{tr('account_settings.cancel', 'Cancel')}</Text>
        </Button>
        <Button
          type="submit"
          size="400"
          variant="Primary"
          fill="Solid"
          radii="300"
          disabled={changing}
          before={changing ? <Spinner size="200" variant="Primary" fill="Solid" /> : undefined}
        >
          <Text as="span" size="B400">
            {tr('account_settings.change_password', 'Change Password')}
          </Text>
        </Button>
        {changeState.status === AsyncStatus.Success && (
          <Text role="status" size="T200" style={{ color: color.Success.Main }}>
            {tr('account_settings.password_changed', 'Password changed.')}
          </Text>
        )}
      </Box>
      {changeState.status === AsyncStatus.Error && (
        <Text role="alert" size="T200" style={{ color: color.Critical.Main }}>
          <b>{changePasswordErrorMessage(changeState.error)}</b>
        </Text>
      )}
    </Box>
  );
}

export function Password() {
  const [editing, setEditing] = useState(false);
  const capabilities = useCapabilities();
  if (capabilities['m.change_password']?.enabled === false) return null;

  return (
    <div className={css.AccessRow} data-settings-row="">
      <KeyRound className={css.Symbol} aria-hidden strokeWidth={1.6} />
      <div className={css.Detail}>
        <h3>{tr('settings.section.password', 'Password')}</h3>
        <p>{tr('account_settings.other_devices', 'Other devices stay signed in.')}</p>
      </div>
      {!editing ? (
        <button className={css.Outline} type="button" onClick={() => setEditing(true)}>
          {tr('account_settings.change_password', 'Change Password')}
        </button>
      ) : (
        <ChangePassword onCancel={() => setEditing(false)} />
      )}
    </div>
  );
}
