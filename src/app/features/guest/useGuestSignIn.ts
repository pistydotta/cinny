import { useCallback, useState } from 'react';
import { useAutoDiscoveryInfo } from '../../hooks/useAutoDiscoveryInfo';
import { CustomLoginResponse, login, useLoginComplete } from '../../pages/auth/login/loginUtil';
import { ApiError } from '../../utils/blazeroomApi';
import { markRegistered } from '../first-login/firstLogin';
import { guestApi, guestErrorMessage } from './guestApi';
import { GuestTicket, clearGuestTicket, saveGuestTicket } from './guestTicket';

// The name is no longer theirs, so there is nothing to try again.
const LOST = ['gone', 'denied', 'user_taken'];
export type LostReason = 'gone' | 'denied' | 'user_taken';

export type GuestSignIn = {
  signIn: (ticket: GuestTicket) => Promise<void>;
  busy: boolean;
  error: string;
};

// Trades the ticket for a session and opens the app. Called once by the page (GuestEntry), which
// stays while the ticket's step changes the part shown.
export const useGuestSignIn = (
  onLost: (reason: LostReason, userId: string) => void
): GuestSignIn => {
  const baseUrl = useAutoDiscoveryInfo()['m.homeserver'].base_url;
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [signedIn, setSignedIn] = useState<CustomLoginResponse>();
  useLoginComplete(signedIn);

  const signIn = useCallback(
    async (ticket: GuestTicket) => {
      setBusy(true);
      setError('');
      try {
        const { userId, password } = await guestApi.session(ticket.ticket);
        const response = await login(baseUrl, {
          type: 'm.login.password',
          identifier: { type: 'm.id.user', user: userId },
          password,
          initial_device_display_name: 'blazeroom Web',
        });
        if (ticket.step !== 'entered') markRegistered(userId, Date.now());
        saveGuestTicket({ ...ticket, step: 'entered' });
        setSignedIn(response);
      } catch (err) {
        setBusy(false);
        if (err instanceof ApiError && LOST.includes(err.code)) {
          clearGuestTicket();
          onLost(err.code as LostReason, ticket.userId);
          return;
        }
        setError(guestErrorMessage(err));
      }
    },
    [baseUrl, onLost]
  );

  return { signIn, busy, error };
};
