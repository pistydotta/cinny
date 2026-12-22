import React, { useMemo, useRef, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Box, Button, Icon, Icons, Input, Spinner, Text } from 'folds';
import { Server, ServerCog } from 'lucide-react';
import { useMatrixClient } from '../../../hooks/useMatrixClient';
import { createServerApi, serverError } from '../../admin/serverApi';
import { tr } from '../../translation/tr';
import { ServerPanel } from './ServerPanel';
import * as css from './accounts.css';

function LoadError({ error, retry }: { error: unknown; retry: () => void }) {
  return (
    <Box direction="Column" gap="200" alignItems="Center" className={css.Note}>
      <span role="alert" className={css.Danger}>
        {serverError(error)}
      </span>
      <Button size="300" variant="Secondary" fill="Soft" outlined onClick={retry}>
        <Text size="B300">{tr('common.try_again', 'Try again')}</Text>
      </Button>
    </Box>
  );
}

const focusBack = (button: HTMLButtonElement | null) => {
  if (button?.offsetWidth) button.focus();
};

export function Servers() {
  const mx = useMatrixClient();
  const api = useMemo(() => createServerApi(() => mx.getAccessToken()), [mx]);
  const userId = mx.getSafeUserId();
  const [filter, setFilter] = useState('');
  const [id, setId] = useState('');
  const previous = useRef<HTMLButtonElement | null>(null);
  const servers = useQuery({
    queryKey: ['servers', userId],
    queryFn: api.list,
    retry: false,
    gcTime: 0,
  });
  const detail = useQuery({
    queryKey: ['servers', userId, id],
    queryFn: () => api.get(id),
    enabled: !!id,
    retry: false,
    gcTime: 0,
  });
  const term = filter.trim().toLowerCase();
  const shown = servers.data?.filter((s) =>
    [s.name, s.spaceId, s.owner].some((value) => value?.toLowerCase().includes(term))
  );
  const title = tr('servers.title', 'Servers');
  const search = tr('servers.search', 'Search by server or owner');
  return (
    <div className={css.Frame}>
      <div className={css.Panel} data-open={!!id}>
        <div className={css.ListColumn}>
          <div className={css.Search}>
            <Input
              size="400"
              variant="Background"
              before={<Icon size="50" src={Icons.Search} />}
              type="search"
              placeholder={search}
              aria-label={search}
              value={filter}
              onChange={(e) => {
                setFilter(e.currentTarget.value);
                setId('');
              }}
            />
          </div>
          {servers.error && <LoadError error={servers.error} retry={() => servers.refetch()} />}
          {servers.isLoading && (
            <div className={css.Note}>
              <Spinner variant="Secondary" />
            </div>
          )}
          {shown?.length === 0 && (
            <div className={css.Note}>
              <p>{tr('servers.none', 'No servers found.')}</p>
              {term && (
                <Button
                  size="300"
                  variant="Secondary"
                  fill="Soft"
                  outlined
                  onClick={() => setFilter('')}
                >
                  <Text size="B300">{tr('admin.accounts.clear', 'Clear search')}</Text>
                </Button>
              )}
            </div>
          )}
          <div className={css.Rows}>
            {shown?.map((s) => (
              <button
                key={s.spaceId}
                type="button"
                className={css.Row}
                aria-current={s.spaceId === id}
                onClick={(e) => {
                  previous.current = e.currentTarget;
                  setId(s.spaceId);
                }}
              >
                <Server size={20} aria-hidden />
                <span className={css.Who}>
                  <span className={css.Name} title={s.name || s.spaceId}>
                    {s.name || s.spaceId}
                  </span>
                  <span className={css.Meta} title={s.owner || s.spaceId}>
                    {s.owner || s.spaceId}
                  </span>
                </span>
                <span className={css.State}>{s.members}</span>
              </button>
            ))}
          </div>
        </div>
        {id ? (
          <div key={id} className={`${css.Details} ${css.ServerDetails}`}>
            <Button
              ref={focusBack}
              className={css.Back}
              size="300"
              variant="Secondary"
              fill="None"
              before={<Icon size="100" src={Icons.ArrowLeft} />}
              onClick={() => {
                setId('');
                requestAnimationFrame(() => previous.current?.focus());
              }}
            >
              <Text size="B300">{title}</Text>
            </Button>
            {detail.isLoading && <Spinner variant="Secondary" />}
            {detail.error && <LoadError error={detail.error} retry={() => detail.refetch()} />}
            {detail.data && !detail.error && (
              <ServerPanel
                server={detail.data}
                actions={api.forServer(id)}
                userId={userId}
                reload={async () => {
                  await Promise.all([detail.refetch(), servers.refetch()]);
                }}
              />
            )}
          </div>
        ) : (
          <div className={`${css.Details} ${css.Empty}`}>
            <ServerCog aria-hidden size={44} strokeWidth={1.5} />
            <span className={css.EmptyTitle}>{tr('servers.pick', 'Pick a server')}</span>
            <span className={css.Intro}>
              {tr('servers.intro', 'Manage members, rooms and permissions without joining.')}
            </span>
          </div>
        )}
      </div>
    </div>
  );
}
