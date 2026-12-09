import { useEffect } from 'react';
import { useCallMembers, useCallSession } from '../../hooks/useCall';
import { useMatrixClient } from '../../hooks/useMatrixClient';
import { CallEmbed } from '../../plugins/call/CallEmbed';
import { readSavedVolume, shouldAutoWatch } from './watchRules';
import { useShares } from './useShares';

// The call's member list fills in over a moment after joining, so a call of three can briefly list
// two. A share only opens by itself once the list has stayed at two this long.
const SETTLE_MS = 2000;

// Opens a new share by itself when two people are in the call. Mounted from CallStatusRenderer,
// next to CallStatus rather than inside it, so it lives as long as the call embed at any width:
// CallStatus is hidden on a phone viewing the call room, which is where the Android app watches.
export function ShareAutoWatch({ callEmbed }: { callEmbed: CallEmbed }) {
  const mx = useMatrixClient();
  const { store, remotes } = useShares(callEmbed.control);
  const callMembers = useCallMembers(useCallSession(callEmbed.room));
  const myUserId = mx.getUserId() ?? undefined;

  useEffect(() => {
    if (!store) return undefined;
    const pending = remotes.filter((share) => !share.decided);
    if (pending.length === 0) return undefined;
    const watch = shouldAutoWatch(
      callMembers.map((member) => member.sender),
      myUserId
    );
    if (watch === undefined) return undefined;
    const decide = () =>
      pending.forEach((share) => {
        store.markDecided(share.id);
        if (watch)
          store.watch(
            share.id,
            readSavedVolume(() => localStorage)
          );
      });
    if (!watch) {
      decide();
      return undefined;
    }
    // A change of members before then runs this again with the new list.
    const timer = window.setTimeout(decide, SETTLE_MS);
    return () => window.clearTimeout(timer);
  }, [store, remotes, callMembers, myUserId]);

  return null;
}
