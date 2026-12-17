import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Copy, Link2, Share2, Trash2 } from 'lucide-react';
import { Button, Spinner, Text, color } from 'folds';
import { useMatrixClient } from '../../hooks/useMatrixClient';
import { useToast } from '../../components/toast';
import { ListPanel, ListRow, ListSection } from '../forge-theme/ListPanel';
import { Select } from '../forge-theme/Select';
import { TipIconButton } from '../tooltips/TipIconButton';
import {
  Invite,
  InviteChoice,
  InvitesInfo,
  createInvitesApi,
  expiresInLabel,
  inviteErrorMessage,
  inviteShareText,
  minutesLabel,
  usageLabel,
  usesLabel,
} from './invitesApi';
import { tr } from '../translation/tr';
import * as css from '../friends/friends.css';

const useCopyInvite = () => {
  const toast = useToast();
  return async (link: string, created = false) => {
    try {
      await navigator.clipboard.writeText(link);
      toast(
        created
          ? tr('invites.created', 'Invite link created and copied')
          : tr('invites.copied', 'Invite link copied')
      );
    } catch {
      toast(
        created
          ? tr('invites.created_not_copied', 'Link created. Copy it manually from Active links.')
          : tr('friends.copy_error', 'Could not copy. Select the text to copy it manually.'),
        'Critical'
      );
    }
  };
};

function InviteRow({
  invite,
  onRevoke,
}: {
  invite: Invite;
  onRevoke: (invite: Invite) => Promise<void>;
}) {
  const copy = useCopyInvite();
  const [revoking, setRevoking] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const canShare = typeof navigator.share === 'function';

  return (
    <ListRow className={css.LinkRow}>
      <span className={css.Who}>
        <span className={css.LinkText} title={invite.link}>
          {invite.link}
        </span>
        <span className={css.Detail}>
          {usageLabel(invite)} · {expiresInLabel(invite.expiresAt)}
        </span>
      </span>
      <div className={css.LinkActions}>
        <TipIconButton
          label={tr('invites.copy_link', 'Copy link')}
          size="300"
          radii="300"
          onClick={() => copy(invite.link)}
        >
          <Copy size={16} aria-hidden />
        </TipIconButton>
        {canShare && (
          <TipIconButton
            label={tr('invites.share', 'Share…')}
            size="300"
            radii="300"
            onClick={() =>
              navigator
                .share({ title: 'blazeroom', text: inviteShareText(invite) })
                .catch(() => undefined)
            }
          >
            <Share2 size={16} aria-hidden />
          </TipIconButton>
        )}
        <TipIconButton
          label={tr('invites.revoke', 'Revoke')}
          size="300"
          radii="300"
          variant="Critical"
          disabled={revoking}
          aria-expanded={confirming}
          onClick={() => setConfirming(!confirming)}
        >
          <Trash2 size={16} aria-hidden />
        </TipIconButton>
      </div>
      {confirming && (
        <div className={css.Confirm}>
          <p className={css.BoxLine}>
            {tr('invites.confirm_revoke', 'Revoke this link? It will stop working immediately.')}
          </p>
          <div className={css.Actions}>
            <Button
              size="300"
              radii="300"
              variant="Secondary"
              fill="Soft"
              outlined
              disabled={revoking}
              onClick={() => setConfirming(false)}
            >
              <Text size="B300">{tr('common.cancel', 'Cancel')}</Text>
            </Button>
            <Button
              size="300"
              radii="300"
              variant="Critical"
              fill="Soft"
              outlined
              disabled={revoking}
              onClick={async () => {
                setRevoking(true);
                await onRevoke(invite);
                setRevoking(false);
                setConfirming(false);
              }}
            >
              <Text size="B300">{tr('invites.revoke', 'Revoke')}</Text>
            </Button>
          </div>
        </div>
      )}
    </ListRow>
  );
}

// "Chamar quem não está aqui": sign-up links for a chosen number of people and time, made from
// inside the app, plus the links you made that still work.
export function InviteLink() {
  const mx = useMatrixClient();
  const api = useMemo(() => createInvitesApi(() => mx.getAccessToken()), [mx]);
  const toast = useToast();

  const copy = useCopyInvite();
  const [info, setInfo] = useState<InvitesInfo>();
  const [choice, setChoice] = useState<InviteChoice>();
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState<string>();

  const load = useCallback(async () => {
    try {
      const next = await api.info();
      setInfo(next);
      setError(undefined);
      setChoice((current) => current ?? next.defaults);
    } catch (e) {
      setError(inviteErrorMessage(e));
    }
  }, [api]);

  useEffect(() => {
    load();
  }, [load]);

  const remaining = info?.remaining ?? null;
  const tooMany = (uses: number | null) => remaining !== null && (uses ?? Infinity) > remaining;

  const handleCreate = async () => {
    if (creating || !choice) return;
    setCreating(true);
    setError(undefined);
    try {
      const created = await api.create(choice);
      await copy(created.link, true);
      await load();
    } catch (e) {
      setError(inviteErrorMessage(e));
    } finally {
      setCreating(false);
    }
  };

  const handleRevoke = async (invite: Invite) => {
    try {
      await api.revoke(invite.token);
      toast(tr('invites.revoked', 'Invite link revoked'));
    } catch (e) {
      toast(inviteErrorMessage(e), 'Critical');
    }
    await load();
  };

  return (
    <>
      <section className={css.Box}>
        <h2 className={css.BoxTitle}>
          <Link2 size={22} aria-hidden />
          {tr('invites.panel_title', 'Invite by link')}
        </h2>
        <p className={css.BoxLine}>
          {tr('invites.panel_line', 'Create a sign-up link for someone new.')}
          {remaining !== null &&
            ` ${
              remaining === 1
                ? tr('invites.remaining_one', 'You can let in 1 more person today.')
                : tr('invites.remaining_n', 'You can let in {{n}} more people today.', {
                    n: remaining,
                  })
            }`}
        </p>
        {info && choice && (
          <>
            <div className={css.Options}>
              <Select
                showLabel
                disabled={creating}
                label={tr('invites.who', 'Who can use it')}
                options={info.options.uses.map((uses) => ({
                  value: uses,
                  name: usesLabel(uses),
                  disabled: tooMany(uses),
                }))}
                value={choice.uses}
                onChange={(uses) => setChoice({ ...choice, uses })}
              />
              <Select
                showLabel
                disabled={creating}
                label={tr('invites.expires_after', 'Expires after')}
                options={info.options.minutes.map((minutes) => ({
                  value: minutes,
                  name: minutesLabel(minutes),
                }))}
                value={choice.minutes}
                onChange={(minutes) => setChoice({ ...choice, minutes })}
              />
            </div>
            <Button
              type="button"
              size="400"
              variant="Secondary"
              fill="Soft"
              outlined
              radii="300"
              disabled={creating || tooMany(choice.uses)}
              onClick={handleCreate}
              before={
                creating ? (
                  <Spinner size="100" variant="Secondary" />
                ) : (
                  <Copy size={16} aria-hidden />
                )
              }
            >
              <Text size="B400">{tr('invites.create_short', 'Create and copy link')}</Text>
            </Button>
          </>
        )}
        {!info && !error && <Spinner variant="Secondary" />}
        {error && (
          <p className={css.Feedback} role="alert" style={{ color: color.Critical.Main }}>
            {error}
          </p>
        )}
        {error && !info && (
          <Button variant="Secondary" fill="Soft" outlined onClick={load}>
            <Text size="B400">{tr('common.try_again', 'Try again')}</Text>
          </Button>
        )}
      </section>
      {info && info.invites.length > 0 && (
        <ListSection
          label={tr('invites.active_n', 'Active links · {{n}}', { n: info.invites.length })}
        >
          <ListPanel>
            {info.invites.map((invite) => (
              <InviteRow key={invite.token} invite={invite} onRevoke={handleRevoke} />
            ))}
          </ListPanel>
        </ListSection>
      )}
    </>
  );
}
