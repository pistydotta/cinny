import React, {
  FormEventHandler,
  ReactNode,
  useCallback,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
} from 'react';
import { Box, Button, Icon, Icons, Input, Spinner, Text, color, config } from 'folds';
import { ChevronRight, Pause, Webhook as WebhookIcon } from 'lucide-react';
import type { Room } from 'matrix-js-sdk/lib/models/room';
import type { MatrixEvent } from 'matrix-js-sdk/lib/models/event';
import { createWebhookApi, Webhook } from '../../admin/webhookApi';
import { useMatrixClient } from '../../../hooks/useMatrixClient';
import { useToast } from '../../../components/toast';
import { tr } from '../../translation/tr';
import { getLanguage } from '../../translation/language';
import { ApiError } from '../../../utils/blazeroomApi';
import { copyToClipboard } from '../../../utils/dom';
import { ForgeDialog } from '../../forge-theme/ForgeDialog';
import { Select } from '../../forge-theme/Select';
import * as css from './accounts.css';
import { AdminAction } from './AdminAction';

function errorMessage(error: unknown) {
  if (error instanceof ApiError) {
    if (error.code === 'encrypted_room')
      return tr(
        'webhooks.encrypted',
        'Encrypted rooms are not supported. Choose an unencrypted chat.'
      );
    if (error.code === 'webhooks_not_configured')
      return tr('webhooks.setup', 'An owner needs to configure the dedicated webhook bot first.');
    if (error.code === 'rate_limited')
      return tr('webhooks.rate_limit', 'Too many messages. Wait a minute and try again.');
    if (error.code === 'forbidden')
      return tr('webhooks.forbidden', 'Only superadmins can manage webhooks.');
  }
  return tr(
    'webhooks.error',
    'Could not complete the request. Check your connection and that the bot can join and post in this server and chat.'
  );
}

const formatDate = (iso: string | null) =>
  iso
    ? new Date(iso).toLocaleString(getLanguage() === 'en' ? 'en' : 'pt-BR', {
        dateStyle: 'medium',
        timeStyle: 'short',
      })
    : tr('webhooks.never', 'Never');

type Api = ReturnType<typeof createWebhookApi>;

// The servers you're in, and the unencrypted chats of one of them: where a webhook may post.
const useDestinations = (spaceId: string) => {
  const mx = useMatrixClient();
  const spaces: Room[] = mx
    .getRooms()
    .filter((room: Room) => room.isSpaceRoom() && room.getMyMembership() === 'join');
  const space = mx.getRoom(spaceId);
  const rooms: Room[] = (space?.currentState.getStateEvents('m.space.child') ?? [])
    .filter((event: MatrixEvent) => event.getContent().via?.length > 0)
    .map((event: MatrixEvent): Room | null => mx.getRoom(event.getStateKey() ?? ''))
    .filter(
      (room: Room | null): room is Room =>
        !!room &&
        !room.isSpaceRoom() &&
        room.getMyMembership() === 'join' &&
        !room.currentState.getStateEvents('m.room.encryption', '')
    );
  return { spaces, rooms };
};

function Field({
  label,
  htmlFor,
  children,
}: {
  label: string;
  htmlFor?: string;
  children: ReactNode;
}) {
  return (
    <Box direction="Column" gap="100">
      <Text as="label" htmlFor={htmlFor} size="L400">
        {label}
      </Text>
      {children}
    </Box>
  );
}

type CreateDialogProps = {
  api: Api;
  onCreated: (id: string, path: string) => void;
  onClose: () => void;
};
function CreateWebhookDialog({ api, onCreated, onClose }: CreateDialogProps) {
  const id = useId();
  const [name, setName] = useState('');
  const [spaceId, setSpaceId] = useState('');
  const [roomId, setRoomId] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const { spaces, rooms } = useDestinations(spaceId);

  const handleSubmit: FormEventHandler<HTMLFormElement> = async (event) => {
    event.preventDefault();
    if (busy || !name.trim() || !roomId) return;
    setBusy(true);
    setError('');
    try {
      const { webhook, path } = await api.create(name.trim(), spaceId, roomId);
      onCreated(webhook.id, path);
    } catch (err) {
      setError(errorMessage(err));
      setBusy(false);
    }
  };

  return (
    <ForgeDialog
      title={tr('webhooks.create', 'Create webhook')}
      onClose={() => !busy && onClose()}
      size="md"
    >
      <Box as="form" onSubmit={handleSubmit} direction="Column" gap="400">
        <Field label={tr('webhooks.name', 'Integration name')} htmlFor={`${id}-name`}>
          <Input
            id={`${id}-name`}
            data-initial-focus
            size="400"
            variant="Background"
            radii="300"
            autoComplete="off"
            placeholder={tr('webhooks.name_placeholder', 'GitHub, Grafana, status page…')}
            value={name}
            onChange={(event) => setName(event.currentTarget.value)}
            maxLength={60}
            required
            readOnly={busy}
          />
        </Field>
        <Field label={tr('webhooks.server', 'Server')}>
          <div className={css.FormSelect}>
            <Select
              label={tr('webhooks.server', 'Server')}
              disabled={busy}
              value={spaceId}
              onChange={(value) => {
                setSpaceId(value);
                setRoomId('');
              }}
              options={[
                {
                  value: '',
                  name: tr('webhooks.choose_server', 'Choose a server'),
                  disabled: true,
                },
                ...spaces.map((space) => ({ value: space.roomId, name: space.name })),
              ]}
            />
          </div>
        </Field>
        <Field label={tr('webhooks.chat', 'Chat (unencrypted)')}>
          <div className={css.FormSelect}>
            <Select
              label={tr('webhooks.chat', 'Chat (unencrypted)')}
              disabled={busy || !spaceId}
              value={roomId}
              onChange={setRoomId}
              options={[
                { value: '', name: tr('webhooks.choose_chat', 'Choose a chat'), disabled: true },
                ...rooms.map((room: Room) => ({ value: room.roomId, name: room.name })),
              ]}
            />
          </div>
          <span className={css.Hint}>
            {spaceId && rooms.length === 0
              ? tr(
                  'webhooks.no_chats',
                  'This server has no unencrypted chat. Create one with encryption off.'
                )
              : tr('webhooks.chat_hint', 'The bot posts there. Encrypted chats are not supported.')}
          </span>
        </Field>
        {error && (
          <Text size="T200" role="alert" style={{ color: color.Critical.Main }}>
            {error}
          </Text>
        )}
        <Box gap="200" justifyContent="End" wrap="Wrap">
          <Button
            type="button"
            variant="Secondary"
            fill="Soft"
            outlined
            disabled={busy}
            onClick={onClose}
          >
            <Text size="B400">{tr('webhooks.cancel', 'Cancel')}</Text>
          </Button>
          <Button
            type="submit"
            variant="Primary"
            fill="Solid"
            disabled={busy || !name.trim() || !roomId}
            before={busy ? <Spinner size="200" variant="Primary" fill="Solid" /> : undefined}
          >
            <Text size="B400">{tr('webhooks.create', 'Create webhook')}</Text>
          </Button>
        </Box>
      </Box>
    </ForgeDialog>
  );
}

function DeleteWebhookDialog({
  hook,
  onConfirm,
  onClose,
}: {
  hook: Webhook;
  onConfirm: () => Promise<unknown>;
  onClose: () => void;
}) {
  const [busy, setBusy] = useState(false);
  return (
    <ForgeDialog
      title={tr('webhooks.delete_title', 'Delete {{name}}?', { name: hook.name })}
      onClose={() => !busy && onClose()}
    >
      <Text size="T300">
        {tr(
          'webhooks.delete_notice',
          'Delete this webhook permanently? Its URL will stop working. Posted messages stay in chat.'
        )}
      </Text>
      <Box gap="200" justifyContent="End">
        <Button variant="Secondary" fill="Soft" outlined disabled={busy} onClick={onClose}>
          <Text size="B400">{tr('webhooks.cancel', 'Cancel')}</Text>
        </Button>
        <Button
          variant="Critical"
          disabled={busy}
          onClick={async () => {
            setBusy(true);
            await onConfirm();
            onClose();
          }}
        >
          <Text size="B400">{tr('webhooks.delete', 'Delete')}</Text>
        </Button>
      </Box>
    </ForgeDialog>
  );
}

function DetailRow({
  label,
  hint,
  children,
}: {
  label: string;
  hint?: ReactNode;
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

// Shown once, after creating or rotating: the server keeps only a hash of it.
function RevealedUrl({ url, onHide }: { url: string; onHide: () => void }) {
  const toast = useToast();
  return (
    <section className={css.Group}>
      <h3 className={css.GroupTitle}>{tr('webhooks.url', 'Webhook URL')}</h3>
      <p className={css.Hint}>
        {tr(
          'webhooks.url_notice',
          'Copy this URL now. It is only shown when created or rotated. Rotating invalidates the old URL.'
        )}
      </p>
      <Input
        aria-label={tr('webhooks.url', 'Webhook URL')}
        value={url}
        readOnly
        size="400"
        variant="Background"
        radii="300"
        autoComplete="off"
        onFocus={(event) => event.currentTarget.select()}
      />
      <Box gap="200" wrap="Wrap">
        <Button
          size="300"
          radii="300"
          variant="Primary"
          fill="Solid"
          onClick={() => {
            copyToClipboard(url);
            toast(tr('webhooks.copied', 'URL copied'));
          }}
        >
          <Text size="B300">{tr('webhooks.copy', 'Copy URL')}</Text>
        </Button>
        <Button size="300" radii="300" variant="Secondary" fill="None" onClick={onHide}>
          <Text size="B300">{tr('webhooks.hide', 'Hide URL')}</Text>
        </Button>
      </Box>
    </section>
  );
}

type DetailsProps = {
  hook: Webhook;
  configured: boolean;
  url: string;
  busy: boolean;
  run: (action: () => Promise<void>, done?: string) => Promise<void>;
  api: Api;
  onUrl: (url: string) => void;
  onBack: () => void;
};
function WebhookDetails({ hook, configured, url, busy, run, api, onUrl, onBack }: DetailsProps) {
  const mx = useMatrixClient();
  const [deleting, setDeleting] = useState(false);
  const reveal = (path: string) => onUrl(new URL(path, window.location.origin).href);

  return (
    <div className={css.Details}>
      <Button
        className={css.Back}
        ref={(button: HTMLButtonElement | null) => button?.offsetWidth && button.focus()}
        size="300"
        variant="Secondary"
        fill="None"
        radii="300"
        before={<Icon size="100" src={Icons.ArrowLeft} />}
        onClick={onBack}
      >
        <Text size="B300">{tr('webhooks.title', 'Webhooks')}</Text>
      </Button>

      <Box direction="Column" gap="100" style={{ minWidth: 0 }}>
        <span className={css.PersonName} title={hook.name}>
          {hook.name}
        </span>
        <div className={css.Tags}>
          <span className={css.Tag}>
            {hook.enabled ? tr('webhooks.enabled', 'Enabled') : tr('webhooks.disabled', 'Disabled')}
          </span>
        </div>
      </Box>

      {url && <RevealedUrl url={url} onHide={() => onUrl('')} />}

      <section className={css.Group}>
        <h3 className={css.GroupTitle}>{tr('webhooks.details', 'Details')}</h3>
        <div className={css.GroupRows}>
          <DetailRow label={tr('webhooks.server', 'Server')}>
            <span className={css.Value}>{mx.getRoom(hook.space_id)?.name ?? hook.space_id}</span>
          </DetailRow>
          <DetailRow label={tr('webhooks.chat_label', 'Chat')}>
            <span className={css.Value}>{mx.getRoom(hook.room_id)?.name ?? hook.room_id}</span>
          </DetailRow>
          <DetailRow label={tr('webhooks.last_used', 'Last successful delivery')}>
            <span className={css.Value}>{formatDate(hook.last_used_at)}</span>
          </DetailRow>
          <DetailRow label={tr('webhooks.created', 'Created')}>
            <span className={css.Value}>{formatDate(hook.created_at)}</span>
          </DetailRow>
        </div>
      </section>

      <section className={css.Group}>
        <h3 className={css.GroupTitle}>{tr('webhooks.actions', 'Actions')}</h3>
        <div className={css.GroupRows}>
          <DetailRow
            label={tr('webhooks.test', 'Send test')}
            hint={tr('webhooks.test_hint', 'Posts a short message in the chat to check it works.')}
          >
            <Button
              size="300"
              radii="300"
              variant="Secondary"
              fill="Soft"
              outlined
              disabled={busy || !hook.enabled || !configured}
              onClick={() =>
                run(() => api.test(hook.id), tr('webhooks.test_sent', 'Test message sent'))
              }
            >
              <Text size="B300">{tr('webhooks.test_button', 'Send')}</Text>
            </Button>
          </DetailRow>
          <DetailRow
            label={
              hook.enabled ? tr('webhooks.disable', 'Disable') : tr('webhooks.enable', 'Enable')
            }
            hint={
              hook.enabled
                ? tr('webhooks.disable_hint', 'The URL stops posting until you enable it again.')
                : tr('webhooks.enable_hint', 'The same URL posts again.')
            }
          >
            <Button
              size="300"
              radii="300"
              variant="Secondary"
              fill="Soft"
              outlined
              disabled={busy}
              onClick={() => run(() => api.enabled(hook.id, !hook.enabled))}
            >
              <Text size="B300">
                {hook.enabled ? tr('webhooks.disable', 'Disable') : tr('webhooks.enable', 'Enable')}
              </Text>
            </Button>
          </DetailRow>
          <DetailRow
            label={tr('webhooks.rotate', 'Rotate URL')}
            hint={tr(
              'webhooks.rotate_hint',
              'Makes a new URL and stops the old one. Use it if the URL leaked.'
            )}
          >
            <Button
              size="300"
              radii="300"
              variant="Secondary"
              fill="Soft"
              outlined
              disabled={busy}
              onClick={() => run(async () => reveal((await api.rotate(hook.id)).path))}
            >
              <Text size="B300">{tr('webhooks.rotate_button', 'Rotate')}</Text>
            </Button>
          </DetailRow>
          <DetailRow
            label={tr('webhooks.delete_label', 'Delete webhook')}
            hint={tr('webhooks.delete_hint', "Can't be undone. Posted messages stay in the chat.")}
          >
            <Button
              size="300"
              radii="300"
              variant="Critical"
              fill="Soft"
              outlined
              disabled={busy}
              onClick={() => setDeleting(true)}
            >
              <Text size="B300">{tr('webhooks.delete', 'Delete')}</Text>
            </Button>
          </DetailRow>
        </div>
      </section>

      {deleting && (
        <DeleteWebhookDialog
          hook={hook}
          onConfirm={() =>
            run(() => api.remove(hook.id), tr('webhooks.deleted', 'Webhook deleted'))
          }
          onClose={() => setDeleting(false)}
        />
      )}
    </div>
  );
}

// Admin > Webhooks: the webhooks on the left, the chosen one on the right, like Contas.
export function Webhooks() {
  const mx = useMatrixClient();
  const toast = useToast();
  const api = useMemo(() => createWebhookApi(() => mx.getAccessToken()), [mx]);
  const [data, setData] = useState<{ configured: boolean; webhooks: Webhook[] }>();
  const [loadError, setLoadError] = useState('');
  const [busy, setBusy] = useState(false);
  const [selectedId, setSelectedId] = useState<string>();
  // The URL just made, for the webhook it belongs to.
  const [revealed, setRevealed] = useState<{ id: string; url: string }>();
  const [creating, setCreating] = useState(false);
  const previousRow = useRef<HTMLButtonElement | null>(null);

  const load = useCallback(async () => {
    try {
      setData(await api.list());
      setLoadError('');
    } catch (err) {
      setLoadError(errorMessage(err));
    }
  }, [api]);

  useEffect(() => {
    load();
  }, [load]);

  const run = async (action: () => Promise<void>, done?: string) => {
    if (busy) return;
    setBusy(true);
    try {
      await action();
      if (done) toast(done);
    } catch (err) {
      toast(errorMessage(err), 'Critical');
    } finally {
      await load();
      setBusy(false);
    }
  };

  const webhooks = data?.webhooks ?? [];
  const selected = webhooks.find((hook) => hook.id === selectedId);
  const createButton = (className?: string) => (
    <Button
      className={className}
      size="400"
      variant="Primary"
      fill="Solid"
      radii="300"
      disabled={!data?.configured}
      before={<Icon size="100" src={Icons.Plus} />}
      onClick={() => setCreating(true)}
    >
      <Text size="B300">{tr('webhooks.create', 'Create webhook')}</Text>
    </Button>
  );

  return (
    <>
      <AdminAction>{createButton()}</AdminAction>
      <div className={css.Lead}>
        <p className={css.Hint} style={{ margin: 0 }}>
          {tr(
            'webhooks.description',
            'Send text and links from external tools into one chat. Only superadmins can manage webhooks. Anyone with its URL can post to that chat.'
          )}
        </p>
        {data && !data.configured && (
          <Text size="T200" role="status" style={{ color: color.Critical.Main }}>
            {tr('webhooks.setup', 'An owner needs to configure the dedicated webhook bot first.')}
          </Text>
        )}
      </div>

      <div className={css.Frame}>
        <div className={css.Panel} data-open={!!selected}>
          <div className={css.ListColumn}>
            <div className={css.Count} role="status">
              {data && tr('webhooks.count', '{{count}} webhooks', { count: webhooks.length })}
            </div>
            {loadError && (
              <Text size="T200" style={{ color: color.Critical.Main, padding: config.space.S300 }}>
                {loadError}
              </Text>
            )}
            {!data && !loadError && (
              <Box justifyContent="Center" style={{ padding: config.space.S400 }}>
                <Spinner variant="Secondary" />
              </Box>
            )}
            {data && webhooks.length === 0 && (
              <div className={css.Note}>
                <p>{tr('webhooks.none', 'No webhooks yet.')}</p>
              </div>
            )}
            <div className={css.Rows}>
              {webhooks.map((hook) => (
                <button
                  key={hook.id}
                  type="button"
                  className={css.Row}
                  aria-current={hook.id === selectedId}
                  data-gone={!hook.enabled}
                  onClick={(event) => {
                    previousRow.current = event.currentTarget;
                    setSelectedId(hook.id);
                  }}
                >
                  <WebhookIcon aria-hidden size={18} />
                  <span className={css.Who}>
                    <span className={css.Name} title={hook.name}>
                      {hook.name}
                    </span>
                    <span className={css.Meta}>
                      {mx.getRoom(hook.space_id)?.name ?? hook.space_id} ·{' '}
                      {mx.getRoom(hook.room_id)?.name ?? hook.room_id}
                    </span>
                  </span>
                  <span className={css.State} data-state={hook.enabled ? 'active' : 'off'}>
                    {!hook.enabled && <Pause size={12} strokeWidth={2.25} aria-hidden />}
                    {hook.enabled
                      ? tr('webhooks.enabled', 'Enabled')
                      : tr('webhooks.disabled', 'Disabled')}
                  </span>
                  <ChevronRight aria-hidden size={16} />
                </button>
              ))}
            </div>
          </div>

          {selected ? (
            <WebhookDetails
              key={selected.id}
              hook={selected}
              configured={!!data?.configured}
              url={revealed?.id === selected.id ? revealed.url : ''}
              busy={busy}
              run={run}
              api={api}
              onUrl={(url) => setRevealed(url ? { id: selected.id, url } : undefined)}
              onBack={() => {
                setSelectedId(undefined);
                requestAnimationFrame(() => previousRow.current?.focus());
              }}
            />
          ) : (
            <div className={`${css.Details} ${css.Empty}`}>
              <WebhookIcon aria-hidden size={44} strokeWidth={1.5} />
              <span className={css.EmptyTitle}>
                {webhooks.length
                  ? tr('webhooks.empty_title', 'Pick a webhook')
                  : tr('webhooks.none_title', 'No webhooks yet')}
              </span>
              <span className={css.Intro}>
                {webhooks.length
                  ? tr(
                      'webhooks.empty_body',
                      'Select one to test it, turn it off, rotate its URL or delete it.'
                    )
                  : tr(
                      'webhooks.none_body',
                      'Create one to let a tool such as GitHub or a monitor post into a chat.'
                    )}
              </span>
              {!webhooks.length && data?.configured && createButton()}
            </div>
          )}
        </div>
      </div>

      {creating && (
        <CreateWebhookDialog
          api={api}
          onCreated={(id, path) => {
            setCreating(false);
            setSelectedId(id);
            setRevealed({ id, url: new URL(path, window.location.origin).href });
            load();
          }}
          onClose={() => setCreating(false)}
        />
      )}
    </>
  );
}
