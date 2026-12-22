import React, { useEffect, useState } from 'react';
import { Check, Copy } from 'lucide-react';
import { TipIconButton } from '../../tooltips/TipIconButton';
import { copyToClipboard } from '../../../utils/dom';
import { tr } from '../../translation/tr';
import * as css from './account.css';

export function MatrixId({ userId }: { userId: string }) {
  const [copied, setCopied] = useState(false);
  useEffect(() => {
    if (!copied) return undefined;
    const timer = window.setTimeout(() => setCopied(false), 1800);
    return () => window.clearTimeout(timer);
  }, [copied]);

  const copy = async () => {
    if (navigator.clipboard) {
      try {
        await navigator.clipboard.writeText(userId);
      } catch {
        return;
      }
    } else copyToClipboard(userId);
    setCopied(true);
  };

  return (
    <div className={css.Id}>
      <span>
        {userId.slice(0, userId.indexOf(':') + 1)}
        <wbr />
        {userId.slice(userId.indexOf(':') + 1)}
      </span>
      <TipIconButton
        size="300"
        variant="Surface"
        onClick={copy}
        label={
          copied
            ? tr('account_settings.copied', 'Copied')
            : tr('account_settings.copy_id', 'Copy Matrix ID')
        }
      >
        {copied ? <Check aria-hidden size={16} /> : <Copy aria-hidden size={16} />}
      </TipIconButton>
    </div>
  );
}
