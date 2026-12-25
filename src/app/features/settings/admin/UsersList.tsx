import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Box, Button, Icon, Icons, Input, Spinner, Text, color, config } from 'folds';
import { ChevronRight, Lock, SlidersHorizontal, UserRoundSearch, X } from 'lucide-react';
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
import {
  sortAccounts,
  accountStatus,
  matchesAccountFilter,
  AccountFilter,
  AccountSort,
} from './accountRules';
import { Segmented } from '../../forge-theme/Segmented';
import { Select } from '../../forge-theme/Select';
import { ForgeDialog } from '../../forge-theme/ForgeDialog';
import { CreateAccountDialog } from './CreateAccountDialog';
import * as css from './accounts.css';
import { AdminAction } from './AdminAction';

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
        {state === 'locked' && <Lock size={12} strokeWidth={2.25} aria-hidden />}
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
  const [show, setShow] = useState<AccountFilter>('all');
  const [sortBy, setSortBy] = useState<AccountSort>('name');
  // On a phone the filter and the order open from one button, so the list shows on entry.
  const [filtering, setFiltering] = useState(false);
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
    users?.filter((user) => matchesAccountFilter(user, show) && matchesUserFilter(user, filter)) ??
      [],
    sortBy
  );
  const selected = users?.find((user) => user.userId === selectedId);

  const filterControls = (
    <>
      <Segmented<AccountFilter>
        label={tr('admin.accounts.show', 'Show')}
        value={show}
        onChange={(value) => {
          setShow(value);
          setSelectedId(undefined);
        }}
        options={[
          { value: 'all', name: tr('admin.accounts.show_all', 'All') },
          { value: 'user', name: tr('admin.accounts.users', 'Users') },
          { value: 'admin', name: tr('admin.accounts.admins', 'Admins') },
          { value: 'superadmin', name: tr('admin.accounts.superadmins', 'Superadmins') },
          { value: 'blocked', name: tr('admin.accounts.blocked', 'Blocked') },
        ]}
      />
      <Select<AccountSort>
        label={tr('admin.accounts.sort', 'Sort by')}
        value={sortBy}
        onChange={setSortBy}
        options={[
          { value: 'name', name: tr('admin.accounts.sort_name', 'Name') },
          { value: 'created', name: tr('admin.accounts.sort_created', 'Newest accounts') },
          { value: 'seen', name: tr('admin.accounts.sort_seen', 'Last seen') },
        ]}
      />
    </>
  );

  return (
    <>
      <AdminAction>
        <Button
          size="400"
          variant="Primary"
          fill="Solid"
          radii="300"
          before={<Icon size="100" src={Icons.Plus} />}
          onClick={() => setCreating(true)}
        >
          <Text size="B300">{tr('admin.create.title', 'Create account')}</Text>
        </Button>
      </AdminAction>

      <div className={`${css.Toolbar} ${css.Lead}`}>
        <div className={css.ToolbarSearch}>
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
        </div>
        <div className={css.WideFilters}>{filterControls}</div>
        <Button
          className={css.FiltersButton}
          size="400"
          variant="Secondary"
          fill="Soft"
          outlined
          radii="300"
          before={<SlidersHorizontal size={16} aria-hidden />}
          onClick={() => setFiltering(true)}
        >
          <Text size="B300">
            {show === 'all'
              ? tr('admin.accounts.filters', 'Filters')
              : tr('admin.accounts.filters_on', 'Filters · 1')}
          </Text>
        </Button>
      </div>

      <div className={css.Frame}>
        <div className={css.Panel} data-open={!!selected}>
          <div className={css.ListColumn}>
            <div className={css.Count} role="status">
              {users &&
                tr('admin.accounts.count', '{{shown}} of {{total}}', {
                  shown: shown.length,
                  total: users.length,
                })}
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
                    setShow('all');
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
            setShow('all');
            setSelectedId(userId);
            load();
          }}
          onClose={() => setCreating(false)}
        />
      )}
      {filtering && (
        <ForgeDialog
          title={tr('admin.accounts.filters', 'Filters')}
          onClose={() => setFiltering(false)}
        >
          <div className={css.FilterSheet}>{filterControls}</div>
          <Button variant="Primary" fill="Solid" onClick={() => setFiltering(false)}>
            <Text size="B400">
              {tr('admin.accounts.show_count', 'Show {{count}}', { count: shown.length })}
            </Text>
          </Button>
        </ForgeDialog>
      )}
    </>
  );
}
