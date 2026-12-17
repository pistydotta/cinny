import React, { FormEventHandler, ReactNode, useState } from 'react';
import { Avatar, Box, Button, Icon, Icons, Text } from 'folds';
import { UserAvatar } from '../../../components/user-avatar';
import { PasswordInput } from '../../../components/password-input';
import { useMatrixClient } from '../../../hooks/useMatrixClient';
import { useMediaAuthentication } from '../../../hooks/useMediaAuthentication';
import { mxcUrlToHttp } from '../../../utils/matrix';
import { copyToClipboard } from '../../../utils/dom';
import { useToast } from '../../../components/toast';
import { useAdminApi } from '../../admin/useAdminApi';
import {
  MIN_PASSWORD_LENGTH,
  ManagedUser,
  generatePassword,
  loginDetails,
  roleLabel,
} from '../../admin/adminApi';
import { Segmented } from '../../forge-theme/Segmented';
import { tr } from '../../translation/tr';
import { getLanguage } from '../../translation/language';
import { DeactivateDialog } from './DeactivateDialog';
import { readOnlyReason, switchableRole } from './accountRules';
import * as css from './accounts.css';

// Runs one change, reports it in a toast and reloads the list; false when it failed.
export type Action = (label: string, run: () => Promise<void>) => Promise<boolean>;

export function AccountAvatar({ user, size }: { user: ManagedUser; size: '300' | '500' }) {
  const mx = useMatrixClient();
  const useAuthentication = useMediaAuthentication();
  const px = size === '500' ? 96 : 48;
  const src = user.avatarUrl
    ? mxcUrlToHttp(mx, user.avatarUrl, useAuthentication, px, px, 'crop') ?? undefined
    : undefined;
  return (
    <Avatar size={size}>
      <UserAvatar
        userId={user.userId}
        src={src}
        alt={user.displayName ?? user.userId}
        renderFallback={() => (
          <Icon size={size === '500' ? '400' : '100'} src={Icons.User} filled />
        )}
      />
    </Avatar>
  );
}

function DetailRow({
  label,
  hint,
  children,
}: {
  label: string;
  hint?: string;
  children?: ReactNode;
}) {
  return (
    <div className={css.DetailRow}>
      <div className={css.RowLabel}>
        <span className={css.Label}>{label}</span>
        {hint && <span className={css.Hint}>{hint}</span>}
      </div>
      {children}
    </div>
  );
}

const formatDate = (iso: string | null | undefined) =>
  iso
    ? new Date(iso).toLocaleString(getLanguage() === 'en' ? 'en' : 'pt-BR', {
        dateStyle: 'medium',
        timeStyle: 'short',
      })
    : '—';

function PasswordRow({ user, act }: { user: ManagedUser; act: Action }) {
  const mx = useMatrixClient();
  const toast = useToast();
  const api = useAdminApi();
  const [open, setOpen] = useState(false);
  const [password, setPassword] = useState('');
  const [done, setDone] = useState<string>();

  const handleSubmit: FormEventHandler<HTMLFormElement> = async (evt) => {
    evt.preventDefault();
    if (password.length < MIN_PASSWORD_LENGTH) return;
    const ok = await act(
      tr('admin.password.done', 'New password set for {{userId}}', { userId: user.userId }),
      () => api.resetPassword(user.userId, password)
    );
    if (ok) {
      setDone(password);
      setPassword('');
    }
  };

  const hint = tr('admin.password.hint', 'Sets a new one and signs them out on every device.');

  if (done) {
    const details = loginDetails(mx.getDomain() ?? '', user.userId, done);
    return (
      <DetailRow label={tr('admin.password.label', 'Password')} hint={hint}>
        <Box direction="Column" gap="200" style={{ flexBasis: '100%' }}>
          <Text size="T200" priority="300">
            {tr('admin.password.send', 'New password set. Send them:')}
          </Text>
          <pre className={css.Credentials}>{details}</pre>
          <Box gap="200">
            <Button
              size="300"
              variant="Secondary"
              fill="Soft"
              outlined
              radii="300"
              onClick={() => {
                copyToClipboard(details);
                toast(tr('admin.login.copied', 'Login details copied'));
              }}
            >
              <Text size="B300">{tr('admin.login.copy', 'Copy login details')}</Text>
            </Button>
            <Button
              size="300"
              variant="Secondary"
              fill="None"
              radii="300"
              onClick={() => {
                setDone(undefined);
                setOpen(false);
              }}
            >
              <Text size="B300">{tr('common.close', 'Close')}</Text>
            </Button>
          </Box>
        </Box>
      </DetailRow>
    );
  }

  return (
    <DetailRow label={tr('admin.password.label', 'Password')} hint={hint}>
      {!open && (
        <Button
          size="300"
          variant="Secondary"
          fill="Soft"
          outlined
          radii="300"
          onClick={() => setOpen(true)}
        >
          <Text size="B300">{tr('admin.password.new', 'New password')}</Text>
        </Button>
      )}
      {open && (
        <Box
          as="form"
          onSubmit={handleSubmit}
          gap="200"
          alignItems="Center"
          wrap="Wrap"
          style={{ flexBasis: '100%' }}
        >
          <Box grow="Yes" direction="Column" style={{ minWidth: 180 }}>
            <PasswordInput
              aria-label={tr('admin.password.new', 'New password')}
              placeholder={tr('admin.password.new', 'New password')}
              autoComplete="new-password"
              size="400"
              variant="Background"
              radii="300"
              required
              autoFocus
              minLength={MIN_PASSWORD_LENGTH}
              value={password}
              onChange={(evt) => setPassword(evt.currentTarget.value)}
            />
          </Box>
          <Button
            type="button"
            size="300"
            variant="Secondary"
            fill="Soft"
            outlined
            radii="300"
            onClick={() => setPassword(generatePassword())}
          >
            <Text size="B300">{tr('admin.password.generate', 'Generate')}</Text>
          </Button>
          <Button type="submit" size="300" variant="Primary" fill="Solid" radii="300">
            <Text size="B300">{tr('admin.password.set', 'Set password')}</Text>
          </Button>
          <Button
            type="button"
            size="300"
            variant="Secondary"
            fill="None"
            radii="300"
            onClick={() => {
              setOpen(false);
              setPassword('');
            }}
          >
            <Text size="B300">{tr('common.cancel', 'Cancel')}</Text>
          </Button>
        </Box>
      )}
    </DetailRow>
  );
}

// On narrow panels the list disappears. Move focus to the way back once on mount.
const focusBack = (button: HTMLButtonElement | null) => {
  if (button?.offsetWidth) button.focus();
};

type AccountDetailsProps = {
  user: ManagedUser;
  act: Action;
  onBack: () => void;
};
export function AccountDetails({ user, act, onBack }: AccountDetailsProps) {
  const mx = useMatrixClient();
  const api = useAdminApi();
  const [deactivating, setDeactivating] = useState(false);
  const reason = readOnlyReason(user, mx.getUserId());
  const values = { userId: user.userId };

  return (
    <div className={css.Details}>
      <Button
        className={css.Back}
        ref={focusBack}
        size="300"
        variant="Secondary"
        fill="None"
        radii="300"
        before={<Icon size="100" src={Icons.ArrowLeft} />}
        onClick={onBack}
      >
        <Text size="B300">{tr('admin.accounts.back', 'Accounts')}</Text>
      </Button>

      <div className={css.Person}>
        <AccountAvatar user={user} size="500" />
        <Box direction="Column" gap="100" style={{ minWidth: 0 }}>
          <span className={css.PersonName}>{user.displayName || user.userId}</span>
          <span className={css.Meta}>{user.userId}</span>
          {(user.deactivated || user.locked) && (
            <div className={css.Tags}>
              {user.deactivated && (
                <span className={css.Tag}>{tr('admin.state.deactivated', 'Deactivated')}</span>
              )}
              {user.locked && (
                <span className={css.Tag} data-tone="danger">
                  {tr('admin.state.locked', 'Locked')}
                </span>
              )}
            </div>
          )}
        </Box>
      </div>

      <section className={css.Group}>
        <h3 className={css.GroupTitle}>{tr('admin.details.account', 'Account')}</h3>
        <div className={css.GroupRows}>
          <DetailRow
            label={tr('admin.details.role', 'Role')}
            hint={
              switchableRole(user)
                ? tr('admin.details.role_hint', 'Admins create accounts and manage regular users.')
                : undefined
            }
          >
            {switchableRole(user) ? (
              <Segmented
                label={tr('admin.details.role', 'Role')}
                options={[
                  { value: 'user', name: roleLabel('user') },
                  { value: 'admin', name: roleLabel('admin') },
                ]}
                value={user.role}
                onChange={(next) => {
                  if (next === user.role) return;
                  act(
                    next === 'admin'
                      ? tr('admin.role.made_admin', '{{userId}} is now an admin', values)
                      : tr('admin.role.made_user', '{{userId}} is now a regular user', values),
                    () => api.setAdmin(user.userId, next === 'admin')
                  );
                }}
              />
            ) : (
              <span className={css.Value}>{roleLabel(user.role)}</span>
            )}
          </DetailRow>
          <DetailRow label={tr('admin.details.created', 'Created')}>
            <span className={css.Value}>{formatDate(user.createdAt)}</span>
          </DetailRow>
          {user.lastSeenAt && (
            <DetailRow label={tr('admin.details.last_seen', 'Last seen')}>
              <span className={css.Value}>{formatDate(user.lastSeenAt)}</span>
            </DetailRow>
          )}
        </div>
      </section>

      {reason && <p className={css.Hint}>{reason}</p>}

      {user.canEdit && (
        <section className={css.Group}>
          <h3 className={css.GroupTitle}>{tr('admin.details.access', 'Access')}</h3>
          <div className={css.GroupRows}>
            <PasswordRow key={user.userId} user={user} act={act} />
            <DetailRow
              label={
                user.locked
                  ? tr('admin.lock.locked_label', 'Locked')
                  : tr('admin.lock.label', 'Lock account')
              }
              hint={tr(
                'admin.lock.hint',
                "They can't log in or use their sessions. Unlocking gives the account back as it was."
              )}
            >
              <Button
                size="300"
                variant="Secondary"
                fill="Soft"
                outlined
                radii="300"
                onClick={() =>
                  act(
                    user.locked
                      ? tr('admin.lock.unlocked', 'Unlocked {{userId}}', values)
                      : tr('admin.lock.locked', 'Locked {{userId}}', values),
                    () => api.setLocked(user.userId, !user.locked)
                  )
                }
              >
                <Text size="B300">
                  {user.locked ? tr('admin.lock.unlock', 'Unlock') : tr('admin.lock.lock', 'Lock')}
                </Text>
              </Button>
            </DetailRow>
            {user.canDeactivate && (
              <DetailRow
                label={tr('admin.deactivate.action', 'Deactivate account')}
                hint={tr('admin.deactivate.hint', "Can't be undone. The username stays taken.")}
              >
                <Button
                  size="300"
                  variant="Critical"
                  fill="Soft"
                  outlined
                  radii="300"
                  onClick={() => setDeactivating(true)}
                >
                  <Text size="B300">{tr('admin.deactivate.confirm', 'Deactivate')}</Text>
                </Button>
              </DetailRow>
            )}
          </div>
        </section>
      )}

      {deactivating && (
        <DeactivateDialog
          user={user}
          onConfirm={() =>
            act(tr('admin.deactivate.done', 'Deactivated {{userId}}', values), () =>
              api.deactivate(user.userId)
            )
          }
          onClose={() => setDeactivating(false)}
        />
      )}
    </div>
  );
}
