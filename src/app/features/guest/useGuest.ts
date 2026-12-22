import { useMatrixClient } from '../../hooks/useMatrixClient';
import { GuestTicket, useGuestTicket } from './guestTicket';

// The signed-in person's guest ticket, or undefined for an ordinary account.
export const useGuest = (): GuestTicket | undefined => {
  const userId = useMatrixClient().getSafeUserId();
  const ticket = useGuestTicket();
  return ticket?.userId === userId ? ticket : undefined;
};
