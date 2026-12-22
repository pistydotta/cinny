import React, { useEffect, useState } from 'react';
import { Box, Button, Icon, IconButton, Icons, Text } from 'folds';
import * as strip from '../app-update/appUpdate.css';
import { tr } from '../translation/tr';
import { guestApi } from './guestApi';
import { shortGuestId } from './guestName';
import { clearGuestTicket } from './guestTicket';
import { useGuest } from './useGuest';
import { GuestPasswordDialog } from './GuestPassword';
import * as css from './guest.css';

/**
 * A strip across the top of the app that says the account is temporary and how to keep it.
 * Closing it hides it until the app is loaded again.
 */
export function GuestBanner() {
  const guest = useGuest();
  const secret = guest?.ticket;
  const [closed, setClosed] = useState(false);
  const [open, setOpen] = useState(false);

  // The password may have been made elsewhere, or by an admin: then this isn't a guest anymore.
  useEffect(() => {
    if (!secret) return;
    guestApi
      .status(secret)
      .then((status) => {
        if (status === 'gone') clearGuestTicket();
      })
      .catch(() => undefined);
  }, [secret]);

  if (!guest) return null;

  return (
    <>
      {!closed && (
        <Box className={strip.Strip} shrink="No" alignItems="Center" role="status">
          <Icon className={strip.Icon} size="100" src={Icons.Clock} />
          <Text className={strip.Text} size="T300">
            <span className={css.StripLong}>
              {tr(
                'guest.banner.long',
                'You are here as a guest ({{name}}). After 24 hours without use, the account is deleted.',
                { name: shortGuestId(guest.userId) }
              )}
            </span>
            <span className={css.StripShort}>{tr('guest.banner.short', 'Guest account')}</span>
          </Text>
          <Button
            className={strip.Update}
            onClick={() => setOpen(true)}
            size="300"
            radii="300"
            variant="Primary"
            fill="Solid"
          >
            <Text size="B300">{tr('guest.password.create', 'Make password')}</Text>
          </Button>
          <IconButton
            className={strip.Close}
            onClick={() => setClosed(true)}
            size="300"
            radii="300"
            variant="Surface"
            fill="None"
            aria-label={tr('common.close', 'Close')}
          >
            <Icon size="100" src={Icons.Cross} />
          </IconButton>
        </Box>
      )}
      {open && <GuestPasswordDialog onClose={() => setOpen(false)} />}
    </>
  );
}
