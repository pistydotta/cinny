import React, { useCallback, useEffect, useState } from 'react';
import { Box, Button, Icon, Icons, Input, Spinner, Text, color, config } from 'folds';
import { useToast } from '../../../components/toast';
import { useAdminApi } from '../../admin/useAdminApi';
import {
  AdminRole,
  ManagedUser,
  adminErrorMessage,
  matchesUserFilter,
  roleLabel,
} from '../../admin/adminApi';
import { tr } from '../../translation/tr';
import { SectionTitle } from '../SettingsPage';
import { AccountAvatar, AccountDetails, Action } from './AccountDetails';
import { sortAccounts } from './accountRules';
import { CreateAccountDialog } from './CreateAccountDialog';
import * as css from './accounts.css';

function AccountRow({
  user,
  selected,
  onSelect,
}: {
  user: ManagedUser;
  selected: boolean;
  onSelect: () => void;
}) {
  const state = [
    roleLabel(user.role),
    user.locked && tr('admin.state.locked', 'Locked'),
    user.deactivated && tr('admin.state.deactivated', 'Deactivated'),
  ]
    .filter(Boolean)
    .join(' · ');

  return (
    <button
      type="button"
      className={css.Row}
      aria-current={selected}
      data-gone={user.deactivated}
      onClick={onSelect}
    >
      <AccountAvatar user={user} size="300" />
      <span className={css.Who}>
        <span className={css.Name}>{user.displayName || user.userId}</span>
        <span className={css.Meta}>{state}</span>
      </span>
    </button>
  );
}

// Admin > Contas: the accounts on the left, the chosen one's details and actions on the right.
export function UsersList({ role }: { role: AdminRole }) {
  const api = useAdminApi();
  const toast = useToast();
  const [users, setUsers] = useState<ManagedUser[]>();
  const [loadError, setLoadError] = useState<string>();
  const [filter, setFilter] = useState('');
  const [selectedId, setSelectedId] = useState<string>();
  const [creating, setCreating] = useState(false);

  const load = useCallback(async () => {
    try {
      setUsers(await api.listUsers());
      setLoadError(undefined);
    } catch (e) {
      setLoadError(adminErrorMessage(e));
    }
  }, [api]);

  useEffect(() => {
    load();
  }, [load]);

  // Runs one change, reports it in a toast and reloads the list so roles and flags are current.
  const act: Action = useCallback(
    async (label, run) => {
      try {
        await run();
        toast(label);
        return true;
      } catch (e) {
        toast(adminErrorMessage(e), 'Critical');
        return false;
      } finally {
        await load();
      }
    },
    [toast, load]
  );

  const shown = sortAccounts(users?.filter((user) => matchesUserFilter(user, filter)) ?? []);
  const selected = users?.find((user) => user.userId === selectedId);

  return (
    <Box direction="Column" gap="300">
      <div className={css.SectionHead}>
        <SectionTitle
          title={
            users
              ? tr('admin.accounts.title_count', 'Accounts ({{count}})', { count: users.length })
              : tr('settings.section.accounts', 'Accounts')
          }
          description={tr(
            'admin.accounts.description',
            'Admins edit regular users; only superadmins edit admins.'
          )}
        />
        <Button
          size="300"
          variant="Primary"
          fill="Solid"
          radii="300"
          before={<Icon size="100" src={Icons.Plus} />}
          onClick={() => setCreating(true)}
        >
          <Text size="B300">{tr('admin.create.title', 'Create account')}</Text>
        </Button>
      </div>

      <div className={css.Frame}>
        <div className={css.Panel} data-open={!!selected}>
          <div className={css.ListColumn}>
            <div className={css.Search}>
              <Input
                size="300"
                variant="Background"
                radii="300"
                before={<Icon size="50" src={Icons.Search} />}
                placeholder={tr('admin.accounts.search', 'Search by name, ID or role')}
                aria-label={tr('admin.accounts.search_label', 'Search accounts')}
                value={filter}
                onChange={(evt) => setFilter(evt.currentTarget.value)}
              />
            </div>
            {loadError && (
              <Text size="T200" style={{ color: color.Critical.Main, padding: config.space.S300 }}>
                {loadError}
              </Text>
            )}
            {!users && !loadError && (
              <Box justifyContent="Center" style={{ padding: config.space.S400 }}>
                <Spinner variant="Secondary" />
              </Box>
            )}
            {users && shown.length === 0 && (
              <p className={css.Note}>{tr('admin.accounts.none', 'No accounts match.')}</p>
            )}
            <div className={css.Rows}>
              {shown.map((user) => (
                <AccountRow
                  key={user.userId}
                  user={user}
                  selected={user.userId === selectedId}
                  onSelect={() => setSelectedId(user.userId)}
                />
              ))}
            </div>
          </div>

          {selected ? (
            <AccountDetails
              key={selected.userId}
              user={selected}
              act={act}
              onBack={() => setSelectedId(undefined)}
            />
          ) : (
            <div className={`${css.Details} ${css.Empty}`}>
              <Icon size="600" src={Icons.User} />
              <span className={css.EmptyTitle}>
                {tr('admin.accounts.empty_title', 'Pick an account')}
              </span>
              <span>
                {tr(
                  'admin.accounts.empty_body',
                  'Its role, password and access show here, ready to change.'
                )}
              </span>
            </div>
          )}
        </div>
      </div>

      {creating && (
        <CreateAccountDialog
          role={role}
          onCreated={(userId) => {
            setSelectedId(userId);
            load();
          }}
          onClose={() => setCreating(false)}
        />
      )}
    </Box>
  );
}
