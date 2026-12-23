import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useAtom, useSetAtom } from 'jotai';
import { Button, Icon, IconButton, Icons, Text } from 'folds';
import { useNavigate } from 'react-router-dom';
import LogoSVG from '../../../../public/res/svg/cinny.svg';
import InviteSound from '../../../../public/sound/invite.ogg';
import { ToastCard } from '../../components/toast/ToastCard';
import { useMatrixClient } from '../../hooks/useMatrixClient';
import { useSetting } from '../../state/hooks/settings';
import { settingsAtom } from '../../state/settings';
import { notificationPermission } from '../../utils/dom';
import { useAdminRole } from '../admin/useAdminApi';
import { getAdminPath } from '../../pages/pathUtils';
import { tr } from '../translation/tr';
import { GuestRequest, createGuestAdminApi } from './guestAdminApi';
import {
  guestRequestsOpenAtom,
  pendingGuestCountAtom,
  requestTag,
  seenRequestsAtom,
  unseenRequests,
  withSeen,
} from './guestAlerts';
import { shortGuestId } from './guestName';
import * as css from './guest.css';

// Someone is waiting on the entry page, but every admin's app asks, on every screen.
const POLL_MS = 15_000;

const usePendingRequests = (): GuestRequest[] => {
  const mx = useMatrixClient();
  const api = useMemo(() => createGuestAdminApi(() => mx.getAccessToken()), [mx]);
  const [requests, setRequests] = useState<GuestRequest[]>([]);
  const setPendingCount = useSetAtom(pendingGuestCountAtom);
  useEffect(() => setPendingCount(requests.length), [requests, setPendingCount]);

  useEffect(() => {
    let current = true;
    const refresh = () =>
      api
        .requests()
        .then((list) => {
          if (current) setRequests(list);
        })
        // Keeps the last list; the next poll tries again.
        .catch(() => undefined);
    refresh();
    const timer = window.setInterval(refresh, POLL_MS);
    window.addEventListener('focus', refresh);
    return () => {
      current = false;
      window.clearInterval(timer);
      window.removeEventListener('focus', refresh);
    };
  }, [api]);

  return requests;
};

const alertText = (requests: GuestRequest[]): string =>
  requests.length === 1
    ? tr('guest.alert.one', '{{name}} wants to enter as a guest', {
        name: shortGuestId(requests[0].userId),
      })
    : tr('guest.alert.many', '{{n}} people want to enter as guests', { n: requests.length });

// The sound, and the computer's own notification when blazeroom isn't the window in front. Follows
// the same two settings as messages do.
const useAnnounce = (open: () => void) => {
  const [showNotifications] = useSetting(settingsAtom, 'showNotifications');
  const [sound] = useSetting(settingsAtom, 'isNotificationSounds');

  return useCallback(
    (arrived: GuestRequest[]) => {
      if (sound) new Audio(InviteSound).play().catch(() => undefined);
      if (document.hasFocus() || !showNotifications || !notificationPermission('granted')) return;
      try {
        const shown = new window.Notification(alertText(arrived), {
          icon: LogoSVG,
          body: arrived.length === 1 ? arrived[0].message ?? undefined : undefined,
          tag: requestTag(arrived[arrived.length - 1]),
          silent: true,
        });
        shown.onclick = () => {
          window.focus();
          open();
          shown.close();
        };
      } catch {
        // Android browsers refuse this constructor; there the push is what notifies.
      }
    },
    [open, showNotifications, sound]
  );
};

function AdminAlerts() {
  const requests = usePendingRequests();
  const [seen, setSeen] = useAtom(seenRequestsAtom);
  const setOpen = useSetAtom(guestRequestsOpenAtom);
  const unseen = unseenRequests(requests, seen);

  const open = useCallback(() => setOpen(true), [setOpen]);
  const announce = useAnnounce(open);
  const announced = useRef<ReadonlySet<string>>(new Set());
  useEffect(() => {
    const arrived = unseenRequests(unseenRequests(requests, seen), announced.current);
    if (!arrived.length) return;
    announced.current = withSeen(announced.current, arrived);
    announce(arrived);
  }, [requests, seen, announce]);

  if (!unseen.length) return null;
  const markSeen = () => setSeen((before) => withSeen(before, unseen));
  const note = unseen.length === 1 ? unseen[0].message : null;

  // Stays until it is answered or closed: someone is waiting on the other side.
  return (
    <ToastCard
      icon={<Icon size="200" src={Icons.UserPlus} />}
      text={
        <>
          {alertText(unseen)}
          {note && <span className={css.AlertNote}>“{note}”</span>}
        </>
      }
      actions={
        <div className={css.RowButtons}>
          <Button
            size="300"
            radii="300"
            variant="Primary"
            fill="Solid"
            onClick={() => {
              markSeen();
              open();
            }}
          >
            <Text size="B300">
              {unseen.length === 1
                ? tr('guest.alert.see', 'See request')
                : tr('guest.alert.see_many', 'See requests')}
            </Text>
          </Button>
          <IconButton
            className={css.AlertClose}
            size="300"
            radii="300"
            variant="Surface"
            fill="None"
            onClick={markSeen}
            aria-label={tr('common.close', 'Close')}
          >
            <Icon size="50" src={Icons.Cross} />
          </IconButton>
        </div>
      }
    />
  );
}

// Mount once. Tells the admins, on any screen, that someone asked to enter as a guest, and opens
// the page that answers it.
export function GuestRequestAlerts() {
  const role = useAdminRole();
  const navigate = useNavigate();
  const [open, setOpen] = useAtom(guestRequestsOpenAtom);

  useEffect(() => {
    if (!open || !role.admin) return;
    setOpen(false);
    navigate(getAdminPath('guests'));
  }, [open, role.admin, setOpen, navigate]);

  if (!role.admin) return null;
  return <AdminAlerts />;
}
