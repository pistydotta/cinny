import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Box, Button, Icon, Icons, Input, Spinner, Text, color, config } from 'folds';
import { ChevronRight, UserRoundSearch, X } from 'lucide-react';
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
import { AccountAvatar, AccountDetails, Action } from './AccountDetails';
import { sortAccounts, accountStatus, AccountStatus } from './accountRules';
import { CreateAccountDialog } from './CreateAccountDialog';
import * as css from './accounts.css';

function AccountRow({
  user,
  selected,
  onSelect,
}: {
  user: ManagedUser;
  selected: boolean;
  onSelect: React.MouseEventHandler<HTMLButtonElement>;
}) {
  const state = accountStatus(user);
  const label = {
    deactivated: tr('admin.state.deactivated', 'Deactivated'),
    locked: tr('admin.state.locked', 'Locked'),
    active: roleLabel(user.role),
  }[state];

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
        {user.displayName && <span className={css.Meta}>{user.userId}</span>}
      </span>
      <span className={css.State} data-state={state}>
        {label}
      </span>
      <ChevronRight aria-hidden size={16} />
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
  const [status, setStatus] = useState<AccountStatus>('all');
  const previousRow = useRef<HTMLButtonElement | null>(null);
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

  const shown = sortAccounts(
    users?.filter(
      (user) =>
        (status === 'all' || status === accountStatus(user)) && matchesUserFilter(user, filter)
    ) ?? []
  );
  const selected = users?.find((user) => user.userId === selectedId);

  return (
    <>
      <Button
        className={css.Create}
        size="400"
        variant="Primary"
        fill="Solid"
        radii="300"
        before={<Icon size="100" src={Icons.Plus} />}
        onClick={() => setCreating(true)}
      >
        <Text size="B300">{tr('admin.create.title', 'Create account')}</Text>
      </Button>

      <div className={css.Frame}>
        <div className={css.Panel} data-open={!!selected}>
          <div className={css.ListColumn}>
            <div className={css.Search}>
              <Input
                size="400"
                variant="Background"
                after={
                  filter && (
                    <button
                      type="button"
                      aria-label={tr('admin.accounts.clear', 'Clear search')}
                      className={css.Clear}
                      onClick={() => setFilter('')}
                    >
                      <X size={16} />
                    </button>
                  )
                }
                radii="300"
                before={<Icon size="50" src={Icons.Search} />}
                placeholder={tr('admin.accounts.search', 'Search by name, ID or role')}
                aria-label={tr('admin.accounts.search_label', 'Search accounts')}
                value={filter}
                onChange={(evt) => {
                  setFilter(evt.currentTarget.value);
                  setSelectedId(undefined);
                }}
              />
              <div className={css.Filter}>
                <select
                  aria-label={tr('admin.accounts.filter', 'Account status')}
                  value={status}
                  onChange={(event) => {
                    setStatus(event.currentTarget.value as AccountStatus);
                    setSelectedId(undefined);
                  }}
                >
                  <option value="all">{tr('admin.accounts.all', 'All accounts')}</option>
                  <option value="active">{tr('admin.accounts.active', 'Active')}</option>
                  <option value="locked">{tr('admin.accounts.locked', 'Locked')}</option>
                  <option value="deactivated">
                    {tr('admin.accounts.deactivated', 'Deactivated')}
                  </option>
                </select>
                <span role="status">
                  {users &&
                    tr('admin.accounts.count', '{{shown}} of {{total}}', {
                      shown: shown.length,
                      total: users.length,
                    })}
                </span>
              </div>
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
              <div className={css.Note}>
                <p>{tr('admin.accounts.none', 'No accounts match.')}</p>
                <Button
                  size="300"
                  variant="Secondary"
                  fill="Soft"
                  onClick={() => {
                    setFilter('');
                    setStatus('all');
                  }}
                >
                  <Text size="B300">{tr('admin.accounts.reset', 'Clear filters')}</Text>
                </Button>
              </div>
            )}
            <div className={css.Rows}>
              {shown.map((user) => (
                <AccountRow
                  key={user.userId}
                  user={user}
                  selected={user.userId === selectedId}
                  onSelect={(evt) => {
                    previousRow.current = evt.currentTarget;
                    setSelectedId(user.userId);
                  }}
                />
              ))}
            </div>
          </div>

          {selected ? (
            <AccountDetails
              key={selected.userId}
              user={selected}
              act={act}
              onBack={() => {
                setSelectedId(undefined);
                requestAnimationFrame(() => previousRow.current?.focus());
              }}
            />
          ) : (
            <div className={`${css.Details} ${css.Empty}`}>
              <UserRoundSearch aria-hidden size={44} strokeWidth={1.5} />
              <span className={css.EmptyTitle}>
                {tr('admin.accounts.empty_title', 'Pick an account')}
              </span>
              <span className={css.Intro}>
                {tr(
                  'admin.accounts.empty_body',
                  'Select a person to review their role, last activity and access.'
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
            setFilter('');
            setStatus('all');
            setSelectedId(userId);
            load();
          }}
          onClose={() => setCreating(false)}
        />
      )}
    </>
  );
}
