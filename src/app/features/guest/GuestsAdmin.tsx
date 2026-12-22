import React, { useEffect, useState } from 'react';
import { useSetAtom } from 'jotai';
import { Box, Button, Icon, Icons, Spinner, Text, color } from 'folds';
import { useToast } from '../../components/toast';
import { usePathWithOrigin } from '../../hooks/usePathWithOrigin';
import { getGuestPath, withSearchParam } from '../../pages/pathUtils';
import { ApiError } from '../../utils/blazeroomApi';
import { copyToClipboard } from '../../utils/dom';
import { adminErrorMessage } from '../admin/adminApi';
import { ForgeDialog } from '../forge-theme/ForgeDialog';
import * as admin from '../settings/admin/accounts.css';
import { tr } from '../translation/tr';
import { CODE_MINUTES } from './guestApi';
import { seenRequestsAtom, withSeen } from './guestAlerts';
import {
  ActiveGuest,
  GuestAdminApi,
  GuestCode,
  GuestRequest,
  shortDuration,
} from './guestAdminApi';
import { shortGuestId } from './guestName';
import { GuestAdmin } from './useGuestAdmin';
import * as css from './guest.css';

type Act = (change: (api: GuestAdminApi) => Promise<void>) => Promise<void>;

function CodeRow({ code, act, busy }: { code: GuestCode; act: Act; busy: boolean }) {
  const toast = useToast();
  const link = withSearchParam(usePathWithOrigin(getGuestPath()), { code: code.code });
  const left = shortDuration(Date.parse(code.expiresAt) - Date.now());

  const handleCopy = () => {
    const until = new Date(code.expiresAt).toLocaleTimeString([], {
      hour: '2-digit',
      minute: '2-digit',
    });
    copyToClipboard(
      tr(
        'guest.admin.share',
        'Come to blazeroom as a guest, no account needed: {{link}}\nCode: {{code}} (works until {{until}})',
        { link, code: code.code, until }
      )
    );
    toast(tr('guest.admin.copied', 'Message copied. Paste it to whoever is coming.'));
  };

  return (
    <div className={css.CodeRow}>
      <div className={css.RowText}>
        <div className={css.BigCode}>{code.code}</div>
        <span className={admin.Hint}>
          {tr('guest.admin.code_left', 'works for {{left}} more · {{uses}} entered', {
            left,
            uses: code.uses,
          })}
        </span>
      </div>
      <div className={css.RowButtons}>
        <Button
          size="300"
          radii="300"
          variant="Secondary"
          fill="Soft"
          outlined
          onClick={handleCopy}
        >
          <Text size="B300">{tr('guest.admin.copy', 'Copy message')}</Text>
        </Button>
        <Button
          size="300"
          radii="300"
          variant="Critical"
          fill="None"
          disabled={busy}
          aria-label={tr('guest.admin.cancel_code_label', 'Cancel code {{code}}', {
            code: code.code,
          })}
          onClick={() => act((api) => api.removeCode(code.code))}
        >
          <Text size="B300">{tr('guest.admin.cancel_code', 'Cancel code')}</Text>
        </Button>
      </div>
    </div>
  );
}

function RequestRow({ request, act, busy }: { request: GuestRequest; act: Act; busy: boolean }) {
  const waited = shortDuration(Date.now() - Date.parse(request.askedAt));
  return (
    <div className={css.CodeRow}>
      <div className={css.RowText}>
        <div className={css.RowName}>{shortGuestId(request.userId)}</div>
        {request.message && (
          <Text size="T300" style={{ overflowWrap: 'anywhere' }}>
            “{request.message}”
          </Text>
        )}
        <span className={admin.Hint}>
          {tr('guest.admin.waited', 'asked {{waited}} ago', { waited })}
        </span>
      </div>
      <div className={css.RowButtons}>
        <Button
          size="300"
          radii="300"
          variant="Secondary"
          fill="Soft"
          outlined
          disabled={busy}
          onClick={() => act((api) => api.decide(request.userId, false))}
        >
          <Text size="B300">{tr('guest.admin.refuse', 'Refuse')}</Text>
        </Button>
        <Button
          size="300"
          radii="300"
          variant="Primary"
          fill="Solid"
          disabled={busy}
          onClick={() => act((api) => api.decide(request.userId, true))}
        >
          <Text size="B300">{tr('guest.admin.approve', 'Let in')}</Text>
        </Button>
      </div>
    </div>
  );
}

function RemoveDialog({
  guest,
  busy,
  onConfirm,
  onClose,
}: {
  guest: ActiveGuest;
  busy: boolean;
  onConfirm: () => void;
  onClose: () => void;
}) {
  const name = shortGuestId(guest.userId);
  return (
    <ForgeDialog
      title={tr('guest.admin.remove_title', 'Remove {{name}}?', { name })}
      onClose={() => !busy && onClose()}
    >
      <Text size="T300">
        {tr(
          'guest.admin.remove_body',
          "They are signed out now and the account is deleted, with its games and friendships. Their messages stay in the rooms. This can't be undone."
        )}
      </Text>
      <Box gap="200" justifyContent="End">
        <Button variant="Secondary" fill="Soft" outlined onClick={onClose} disabled={busy}>
          <Text size="B400">{tr('common.cancel', 'Cancel')}</Text>
        </Button>
        <Button
          variant="Critical"
          onClick={onConfirm}
          disabled={busy}
          before={busy ? <Spinner variant="Critical" fill="Solid" size="200" /> : undefined}
        >
          <Text size="B400">{tr('guest.admin.remove', 'Remove')}</Text>
        </Button>
      </Box>
    </ForgeDialog>
  );
}

function GuestRow({ guest, onRemove }: { guest: ActiveGuest; onRemove: () => void }) {
  const now = Date.now();
  return (
    <div className={css.CodeRow}>
      <div className={css.RowText}>
        <div className={css.RowName}>{shortGuestId(guest.userId)}</div>
        <span className={admin.Hint}>
          {tr('guest.admin.seen', 'used {{ago}} ago · deleted in {{left}} if not used', {
            ago: shortDuration(now - Date.parse(guest.seenAt)),
            left: shortDuration(Date.parse(guest.expiresAt) - now),
          })}
        </span>
      </div>
      <div className={css.RowButtons}>
        <Button size="300" radii="300" variant="Critical" fill="None" onClick={onRemove}>
          <Text size="B300">{tr('guest.admin.remove', 'Remove')}</Text>
        </Button>
      </div>
    </div>
  );
}

// Letting people in without an account: make a code to pass on, or answer who asked.
export function GuestsAdmin({ state }: { state: GuestAdmin }) {
  const { info, failed, act } = state;
  const toast = useToast();
  const [busy, setBusy] = useState(false);
  const [removing, setRemoving] = useState<ActiveGuest>();
  const setSeen = useSetAtom(seenRequestsAtom);

  // On this page the list itself is the alert.
  useEffect(() => {
    if (info) setSeen((seen) => withSeen(seen, info.requests));
  }, [info, setSeen]);

  const run: Act = async (change) => {
    if (busy) return;
    setBusy(true);
    try {
      await act(change);
    } catch (error) {
      toast(
        error instanceof ApiError && error.status === 404
          ? tr('guest.admin.gone', 'It was already answered, cancelled or expired.')
          : adminErrorMessage(error),
        'Critical'
      );
    } finally {
      setBusy(false);
    }
  };

  if (!info) {
    return failed ? (
      <Text size="T300" style={{ color: color.Critical.Main }}>
        {tr('guest.admin.failed', "Couldn't load the guests. Trying again in a few seconds.")}
      </Text>
    ) : (
      <Box justifyContent="Center">
        <Spinner variant="Secondary" />
      </Box>
    );
  }

  const { codes, requests, guests } = info;
  return (
    <div className={css.Sections}>
      <section className={admin.Group}>
        <div className={css.GroupHead}>
          <div className={css.RowText}>
            <h3 className={admin.GroupTitle}>{tr('guest.admin.codes', 'Entry codes')}</h3>
            <span className={admin.Hint}>
              {tr(
                'guest.admin.codes_hint',
                'Pass a code to whoever is coming. It lasts {{n}} minutes and works for several people.',
                { n: CODE_MINUTES }
              )}
            </span>
          </div>
          <div className={css.RowButtons}>
            <Button
              size="400"
              radii="300"
              variant="Primary"
              fill="Solid"
              disabled={busy}
              before={<Icon size="100" src={Icons.Plus} />}
              onClick={() => run((api) => api.createCode())}
            >
              <Text size="B400">{tr('guest.admin.new_code', 'New code')}</Text>
            </Button>
          </div>
        </div>
        {codes.length > 0 && (
          <div className={admin.GroupRows}>
            {codes.map((code) => (
              <CodeRow key={code.code} code={code} act={run} busy={busy} />
            ))}
          </div>
        )}
      </section>

      <section className={admin.Group}>
        <h3 className={admin.GroupTitle}>
          {tr('guest.admin.requests', 'Asking to enter')}
          {requests.length > 0 && ` · ${requests.length}`}
        </h3>
        {requests.length > 0 ? (
          <div className={admin.GroupRows}>
            {requests.map((request) => (
              <RequestRow key={request.userId} request={request} act={run} busy={busy} />
            ))}
          </div>
        ) : (
          <span className={admin.Hint}>
            {tr(
              'guest.admin.no_requests',
              'Nobody is waiting. When someone asks, every admin gets an alert in the app, and on the phone if notifications are on.'
            )}
          </span>
        )}
      </section>

      <section className={admin.Group}>
        <h3 className={admin.GroupTitle}>
          {tr('guest.admin.guests', 'Guests')}
          {guests.length > 0 && ` · ${guests.length}`}
        </h3>
        <span className={admin.Hint}>
          {tr(
            'guest.admin.guests_hint',
            'Each one is deleted after 24 hours without use. Whoever makes a password becomes an ordinary account and moves to Accounts.'
          )}
        </span>
        {guests.length > 0 && (
          <div className={admin.GroupRows}>
            {guests.map((guest) => (
              <GuestRow key={guest.userId} guest={guest} onRemove={() => setRemoving(guest)} />
            ))}
          </div>
        )}
      </section>

      {removing && (
        <RemoveDialog
          guest={removing}
          busy={busy}
          onClose={() => setRemoving(undefined)}
          onConfirm={async () => {
            await run((api) => api.remove(removing.userId));
            setRemoving(undefined);
          }}
        />
      )}
    </div>
  );
}
