import React, { FormEventHandler, useCallback, useId, useState } from 'react';
import { Box, Button, Input, Spinner, Switch, Text, color } from 'folds';
import { PasswordInput } from '../../../components/password-input';
import { useMatrixClient } from '../../../hooks/useMatrixClient';
import { AsyncStatus, useAsyncCallback } from '../../../hooks/useAsyncCallback';
import { useAlive } from '../../../hooks/useAlive';
import { copyToClipboard } from '../../../utils/dom';
import { useToast } from '../../../components/toast';
import { useAdminApi } from '../../admin/useAdminApi';
import {
  AdminRole,
  MIN_PASSWORD_LENGTH,
  NewAccount,
  adminErrorMessage,
  generatePassword,
  loginDetails,
} from '../../admin/adminApi';
import { ForgeDialog } from '../../forge-theme/ForgeDialog';
import { tr } from '../../translation/tr';
import * as css from './accounts.css';

type Created = { userId: string; password: string };

function CreatedAccount({ created, onClose }: { created: Created; onClose: () => void }) {
  const mx = useMatrixClient();
  const toast = useToast();
  const details = loginDetails(mx.getDomain() ?? '', created.userId, created.password);

  return (
    <>
      <Text size="T300">
        {tr(
          'admin.create.created_hint',
          "Send these to the new person. The password isn't shown again."
        )}
      </Text>
      <pre className={css.Credentials}>{details}</pre>
      <Box gap="200" justifyContent="End" wrap="Wrap">
        <Button
          variant="Secondary"
          fill="Soft"
          outlined
          onClick={() => {
            copyToClipboard(details);
            toast(tr('admin.login.copied', 'Login details copied'));
          }}
        >
          <Text size="B400">{tr('admin.login.copy', 'Copy login details')}</Text>
        </Button>
        <Button variant="Primary" fill="Solid" onClick={onClose}>
          <Text size="B400">{tr('admin.create.done', 'Done')}</Text>
        </Button>
      </Box>
    </>
  );
}

type CreateAccountDialogProps = {
  role: AdminRole;
  onCreated: (userId: string) => void;
  onClose: () => void;
};
// Same as add-user.sh on the server. The person gets their login details from whoever made it.
export function CreateAccountDialog({ role, onCreated, onClose }: CreateAccountDialogProps) {
  const id = useId();
  const mx = useMatrixClient();
  const api = useAdminApi();
  const alive = useAlive();
  const toast = useToast();
  const homeserver = mx.getDomain() ?? '';

  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [makeAdmin, setMakeAdmin] = useState(false);
  const [created, setCreated] = useState<Created>();

  const [createState, create] = useAsyncCallback<string, unknown, [NewAccount]>(
    useCallback((account: NewAccount) => api.createAccount(account), [api])
  );
  const creating = createState.status === AsyncStatus.Loading;

  const handleSubmit: FormEventHandler<HTMLFormElement> = (evt) => {
    evt.preventDefault();
    const name = username.trim();
    if (creating || !name || password.length < MIN_PASSWORD_LENGTH) return;

    // A failure is shown in the form from createState.
    create({ username: name, password, admin: makeAdmin })
      .then((userId) => {
        if (!alive()) return;
        setCreated({ userId, password });
        toast(tr('admin.create.toast', 'Created {{userId}}', { userId }));
        onCreated(userId);
      })
      .catch(() => undefined);
  };

  const title = created
    ? tr('admin.create.created', 'Created {{userId}}', { userId: created.userId })
    : tr('admin.create.title', 'Create account');

  return (
    <ForgeDialog title={title} onClose={() => !creating && onClose()} size="md">
      {created ? (
        <CreatedAccount created={created} onClose={onClose} />
      ) : (
        <Box as="form" onSubmit={handleSubmit} direction="Column" gap="400">
          <Box direction="Column" gap="100">
            <Text as="label" htmlFor={`${id}-username`} size="L400">
              {tr('admin.create.username', 'Username')}
            </Text>
            <Input
              id={`${id}-username`}
              size="400"
              variant="Background"
              radii="300"
              autoComplete="off"
              required
              readOnly={creating}
              placeholder={tr('admin.create.username_placeholder', 'username')}
              value={username}
              onChange={(evt) => setUsername(evt.currentTarget.value)}
              after={
                <Text size="T200" priority="300">
                  :{homeserver}
                </Text>
              }
            />
          </Box>
          <Box direction="Column" gap="100">
            <Text as="label" htmlFor={`${id}-password`} size="L400">
              {tr('admin.create.password', 'Password')}
            </Text>
            <Box gap="200" alignItems="Center">
              <Box grow="Yes" direction="Column">
                <PasswordInput
                  id={`${id}-password`}
                  autoComplete="new-password"
                  size="400"
                  variant="Background"
                  radii="300"
                  required
                  minLength={MIN_PASSWORD_LENGTH}
                  readOnly={creating}
                  value={password}
                  onChange={(evt) => setPassword(evt.currentTarget.value)}
                />
              </Box>
              <Button
                type="button"
                size="400"
                variant="Secondary"
                fill="Soft"
                outlined
                radii="300"
                disabled={creating}
                onClick={() => setPassword(generatePassword())}
              >
                <Text size="B400">{tr('admin.password.generate', 'Generate')}</Text>
              </Button>
            </Box>
            <Text size="T200" priority="300">
              {tr(
                'admin.create.password_hint',
                'At least {{count}} characters. They can change it later in Settings → Account.',
                { count: MIN_PASSWORD_LENGTH }
              )}
            </Text>
          </Box>
          {role.superadmin && (
            <Box alignItems="Center" justifyContent="SpaceBetween" gap="300">
              <Box direction="Column">
                <Text size="T300">{tr('admin.create.make_admin', 'Server admin')}</Text>
                <Text size="T200" priority="300">
                  {tr(
                    'admin.create.make_admin_hint',
                    'Can create accounts and manage regular users. Only for people you fully trust.'
                  )}
                </Text>
              </Box>
              <Switch variant="Critical" value={makeAdmin} onChange={setMakeAdmin} />
            </Box>
          )}
          {createState.status === AsyncStatus.Error && (
            <Text size="T200" style={{ color: color.Critical.Main }}>
              <b>{adminErrorMessage(createState.error)}</b>
            </Text>
          )}
          <Box gap="200" justifyContent="End">
            <Button
              type="button"
              variant="Secondary"
              fill="Soft"
              outlined
              onClick={onClose}
              disabled={creating}
            >
              <Text size="B400">{tr('common.cancel', 'Cancel')}</Text>
            </Button>
            <Button
              type="submit"
              variant="Primary"
              fill="Solid"
              disabled={creating}
              before={creating ? <Spinner size="200" variant="Primary" fill="Solid" /> : undefined}
            >
              <Text size="B400">{tr('admin.create.submit', 'Create account')}</Text>
            </Button>
          </Box>
        </Box>
      )}
    </ForgeDialog>
  );
}
