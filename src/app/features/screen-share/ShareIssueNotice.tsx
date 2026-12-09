import { useEffect, useRef } from 'react';
import { useToast } from '../../components/toast';
import { CallEmbed } from '../../plugins/call/CallEmbed';
import { tr } from '../translation/tr';
import type { ShareIssue } from '../../../element-call/shareState';
import { useShares } from './useShares';

const message = (kind: ShareIssue['kind']): string => {
  if (kind === 'no-sound')
    return tr(
      'screen_share.issue_no_sound',
      "Couldn't capture the PC sound: you're live without it."
    );
  if (kind === 'pick-again')
    return tr(
      'screen_share.issue_pick_again',
      "Couldn't capture the PC sound. Pick the screen again to go live without it."
    );
  return tr(
    'screen_share.issue_failed',
    "Couldn't share the screen. Try again without the PC sound."
  );
};

// Says what went wrong with the person's own share. Element Call only logs a failed share, so the
// button used to do nothing at all.
export function ShareIssueNotice({ callEmbed }: { callEmbed: CallEmbed }) {
  const { issue } = useShares(callEmbed.control);
  const toast = useToast();
  // A remounted notice doesn't repeat a problem already said.
  const said = useRef(issue);

  useEffect(() => {
    if (!issue || issue === said.current) return;
    said.current = issue;
    toast(message(issue.kind), 'Critical');
  }, [issue, toast]);

  return null;
}
