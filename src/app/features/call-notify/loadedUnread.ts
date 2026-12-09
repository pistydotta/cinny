export type LoadedEvent = {
  id?: string;
  ts: number;
  notifies: boolean;
};

// Whether a room has something to read, from the events the client has loaded. A voice room's
// loaded window is often nothing but call join/leave events, which pushes out the event the read
// receipt points at; upstream Cinny then calls the room unread whatever lies behind them. The
// receipt's time tells most of those cases apart, and the server's count, which our push rules
// keep call events out of in group rooms (silentCallRules.ts), settles the rest.
export const unreadInLoadedEvents = ({
  events,
  readUpToId,
  receiptTs,
  serverTotal,
}: {
  events: LoadedEvent[];
  readUpToId: string | null;
  receiptTs: number | undefined;
  serverTotal: number;
}): boolean => {
  for (let i = events.length - 1; i >= 0; i -= 1) {
    const event = events[i];
    if (event.id !== undefined && event.id === readUpToId) return false;
    if (event.notifies) return receiptTs === undefined || event.ts > receiptTs;
  }
  // Nothing to read is loaded and the receipt is older than what is: a gap may hide messages.
  const oldest = events[0];
  if (oldest && receiptTs !== undefined && receiptTs >= oldest.ts) return false;
  return serverTotal > 0;
};
