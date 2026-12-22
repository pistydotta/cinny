import React, { useCallback, useEffect, useState } from 'react';
import {
  Box,
  Button,
  Modal,
  Overlay,
  OverlayBackdrop,
  OverlayCenter,
  Spinner,
  Text,
  color,
  config,
  toRem,
} from 'folds';
import FocusTrap from 'focus-trap-react';
import { ImageViewer } from '../../../components/image-viewer';
import { ModalWide } from '../../../styles/Modal.css';
import { stopPropagation } from '../../../utils/keyboard';
import { useMatrixClient } from '../../../hooks/useMatrixClient';
import { useMediaAuthentication } from '../../../hooks/useMediaAuthentication';
import { mxcUrlToHttp } from '../../../utils/matrix';
import { feedbackTypeLabel } from '../../feedback/FeedbackForm';
import { FeedbackItem, feedbackErrorMessage, splitFeedback } from '../../feedback/feedbackApi';
import { useFeedbackApi } from '../../feedback/useFeedbackApi';
import { getLanguage } from '../../translation/language';
import { tr } from '../../translation/tr';
import { GroupHint, GroupTitle } from '../../settings-shell/settingsShell.css';
import { ForgeDialog } from '../../forge-theme/ForgeDialog';
import * as css from './accounts.css';

type DeleteDialogProps = {
  onConfirm: () => Promise<unknown>;
  onClose: () => void;
};
function DeleteDialog({ onConfirm, onClose }: DeleteDialogProps) {
  const [busy, setBusy] = useState(false);

  const handleConfirm = async () => {
    setBusy(true);
    await onConfirm();
    setBusy(false);
    onClose();
  };

  return (
    <ForgeDialog
      title={tr('feedback.delete_title', 'Delete this feedback?')}
      onClose={() => !busy && onClose()}
    >
      <Text size="T300">
        {tr(
          'feedback.delete_body',
          "This can't be undone. The message and its screenshot are deleted from the server."
        )}
      </Text>
      <Box gap="200" justifyContent="End">
        <Button variant="Secondary" fill="Soft" outlined onClick={onClose} disabled={busy}>
          <Text size="B400">{tr('common.cancel', 'Cancel')}</Text>
        </Button>
        <Button
          variant="Critical"
          onClick={handleConfirm}
          disabled={busy}
          before={busy ? <Spinner variant="Critical" fill="Solid" size="200" /> : undefined}
        >
          <Text size="B400">{tr('feedback.delete', 'Delete')}</Text>
        </Button>
      </Box>
    </ForgeDialog>
  );
}

type FeedbackRowProps = {
  item: FeedbackItem;
  act: (run: () => Promise<void>) => Promise<void>;
};
function FeedbackRow({ item, act }: FeedbackRowProps) {
  const mx = useMatrixClient();
  const useAuthentication = useMediaAuthentication();
  const api = useFeedbackApi();
  const [deleting, setDeleting] = useState(false);
  const [viewing, setViewing] = useState(false);
  const imageUrl = item.screenshotUrl
    ? mxcUrlToHttp(mx, item.screenshotUrl, useAuthentication) ?? undefined
    : undefined;

  return (
    <div className={css.Item}>
      <div className={css.RowLabel}>
        <span className={css.Label}>{feedbackTypeLabel(item.type)}</span>
        <span className={css.Hint}>
          {item.userId} ·{' '}
          {new Date(item.createdAt).toLocaleString(getLanguage() === 'en' ? 'en' : 'pt-BR', {
            dateStyle: 'medium',
            timeStyle: 'short',
          })}
        </span>
      </div>
      <Text size="T300" style={{ whiteSpace: 'pre-wrap', overflowWrap: 'anywhere' }}>
        {item.body}
      </Text>
      {imageUrl && (
        // Not a link: a new tab has no session for the service worker to authenticate media with.
        <button
          type="button"
          onClick={() => setViewing(true)}
          style={{ all: 'unset', cursor: 'zoom-in', maxWidth: '100%' }}
        >
          <img
            src={imageUrl}
            alt={tr('feedback.screenshot_alt', 'Screenshot')}
            style={{
              display: 'block',
              maxWidth: '100%',
              maxHeight: toRem(320),
              borderRadius: config.radii.R300,
            }}
          />
        </button>
      )}
      {imageUrl && viewing && (
        <Overlay open backdrop={<OverlayBackdrop />}>
          <OverlayCenter>
            <FocusTrap
              focusTrapOptions={{
                initialFocus: false,
                onDeactivate: () => setViewing(false),
                clickOutsideDeactivates: true,
                escapeDeactivates: stopPropagation,
              }}
            >
              <Modal className={ModalWide} size="500">
                <ImageViewer
                  src={imageUrl}
                  alt={tr('feedback.screenshot_alt', 'Screenshot')}
                  requestClose={() => setViewing(false)}
                />
              </Modal>
            </FocusTrap>
          </OverlayCenter>
        </Overlay>
      )}
      <Box gap="200" wrap="Wrap">
        <Button
          size="300"
          radii="300"
          variant="Secondary"
          fill="Soft"
          outlined
          onClick={() => act(() => api.setDone(item.id, !item.doneAt))}
        >
          <Text size="B300">
            {item.doneAt
              ? tr('feedback.reopen', 'Reopen')
              : tr('feedback.mark_done', 'Mark as done')}
          </Text>
        </Button>
        <Button
          size="300"
          radii="300"
          variant="Critical"
          fill="Soft"
          outlined
          onClick={() => setDeleting(true)}
        >
          <Text size="B300">{tr('feedback.delete', 'Delete')}</Text>
        </Button>
      </Box>
      {deleting && (
        <DeleteDialog
          onConfirm={() => act(() => api.remove(item.id))}
          onClose={() => setDeleting(false)}
        />
      )}
    </div>
  );
}

export function FeedbackList() {
  const api = useFeedbackApi();
  const [items, setItems] = useState<FeedbackItem[]>();
  const [error, setError] = useState<string>();
  const [showDone, setShowDone] = useState(false);

  const load = useCallback(async () => {
    try {
      setItems(await api.list());
    } catch (e) {
      setError(feedbackErrorMessage(e));
    }
  }, [api]);

  useEffect(() => {
    load();
  }, [load]);

  // The list reloads after a failure too: another admin may have just deleted the item.
  const act = useCallback(
    async (run: () => Promise<void>) => {
      setError(undefined);
      try {
        await run();
      } catch (e) {
        setError(feedbackErrorMessage(e));
      }
      await load();
    },
    [load]
  );

  const { open, done } = splitFeedback(items ?? []);

  return (
    <Box direction="Column" gap="100">
      <h2 className={GroupTitle}>{tr('feedback.title', 'Help & feedback')}</h2>
      <p className={GroupHint}>
        {tr('settings.feedback_inbox', 'What people sent from Settings > Help & about.')}
      </p>
      {error && (
        <Text size="T200" style={{ color: color.Critical.Main }}>
          <b>{error}</b>
        </Text>
      )}
      {items && open.length === 0 && (
        <Text size="T200" priority="300">
          {tr('feedback.none_open', 'Nothing open.')}
        </Text>
      )}
      {open.length > 0 && (
        <div className={css.GroupRows}>
          {open.map((item) => (
            <FeedbackRow key={item.id} item={item} act={act} />
          ))}
        </div>
      )}
      {done.length > 0 && (
        <Box>
          <Button
            size="300"
            radii="300"
            variant="Secondary"
            fill="None"
            aria-expanded={showDone}
            onClick={() => setShowDone((value) => !value)}
          >
            <Text size="B300">
              {tr('feedback.done_count', 'Done ({{count}})', { count: done.length })}
            </Text>
          </Button>
        </Box>
      )}
      {showDone && (
        <div className={css.GroupRows}>
          {done.map((item) => (
            <FeedbackRow key={item.id} item={item} act={act} />
          ))}
        </div>
      )}
    </Box>
  );
}
