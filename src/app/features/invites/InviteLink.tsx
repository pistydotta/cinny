import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Box, Button, Icon, Icons, Spinner, Text, color } from 'folds';
import { useMatrixClient } from '../../hooks/useMatrixClient';
import { copyToClipboard } from '../../utils/dom';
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

function InviteRow({
  invite,
  onRevoke,
}: {
  invite: Invite;
  onRevoke: (invite: Invite) => Promise<void>;
}) {
  const toast = useToast();
  const [revoking, setRevoking] = useState(false);
  const canShare = typeof navigator.share === 'function';

  return (
    <ListRow>
      <span className={css.Who}>
        <span className={css.LinkText} title={invite.link}>
          {invite.link.replace(/^https?:\/\//, '')}
        </span>
        <span className={css.Detail}>
          {usageLabel(invite)} · {expiresInLabel(invite.expiresAt)}
        </span>
      </span>
      <TipIconButton
        label={tr('invites.copy_link', 'Copy link')}
        size="300"
        radii="300"
        onClick={() => {
          copyToClipboard(invite.link);
          toast(tr('invites.copied', 'Invite link copied'));
        }}
      >
        <Icon size="100" src={Icons.Link} />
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
          <Icon size="100" src={Icons.External} />
        </TipIconButton>
      )}
      <TipIconButton
        label={tr('invites.revoke', 'Revoke')}
        size="300"
        radii="300"
        variant="Critical"
        disabled={revoking}
        onClick={async () => {
          setRevoking(true);
          await onRevoke(invite);
          setRevoking(false);
        }}
      >
        <Icon size="100" src={Icons.Cross} />
      </TipIconButton>
    </ListRow>
  );
}

// "Chamar quem não está aqui": sign-up links for a chosen number of people and time, made from
// inside the app, plus the links you made that still work.
export function InviteLink() {
  const mx = useMatrixClient();
  const api = useMemo(() => createInvitesApi(() => mx.getAccessToken()), [mx]);
  const toast = useToast();

  const [info, setInfo] = useState<InvitesInfo>();
  const [choice, setChoice] = useState<InviteChoice>();
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState<string>();

  const load = useCallback(async () => {
    try {
      const next = await api.info();
      setInfo(next);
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
      copyToClipboard(created.link);
      toast(tr('invites.created', 'Invite link created and copied'));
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
      <ListPanel className={css.Box}>
        <h2 className={css.BoxTitle}>
          {tr('invites.panel_title', 'Bring someone who isn’t here')}
        </h2>
        <p className={css.BoxLine}>
          {tr('invites.panel_line', 'A sign-up link with the code already filled in.')}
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
            <Select
              showLabel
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
              label={tr('invites.expires_after', 'Expires after')}
              options={info.options.minutes.map((minutes) => ({
                value: minutes,
                name: minutesLabel(minutes),
              }))}
              value={choice.minutes}
              onChange={(minutes) => setChoice({ ...choice, minutes })}
            />
            <Box>
              <Button
                type="button"
                size="300"
                variant="Primary"
                fill="Solid"
                radii="300"
                disabled={creating || tooMany(choice.uses)}
                onClick={handleCreate}
                before={
                  creating ? <Spinner size="100" variant="Primary" fill="Solid" /> : undefined
                }
              >
                <Text size="B300">{tr('invites.create_short', 'Create link')}</Text>
              </Button>
            </Box>
          </>
        )}
        {!info && !error && <Spinner variant="Secondary" />}
        {error && (
          <p className={css.Feedback} role="alert" style={{ color: color.Critical.Main }}>
            {error}
          </p>
        )}
      </ListPanel>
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
