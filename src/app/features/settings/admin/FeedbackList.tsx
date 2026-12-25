import React, { useCallback, useEffect, useState } from 'react';
import {
  Box,
  Button,
  Icons,
  Menu,
  MenuItem,
  Modal,
  Overlay,
  OverlayBackdrop,
  OverlayCenter,
  PopOut,
  RectCords,
  Spinner,
  Text,
  color,
  config,
  toRem,
} from 'folds';
import FocusTrap from 'focus-trap-react';
import { Ellipsis } from 'lucide-react';
import { TipIconButton } from '../../tooltips/TipIconButton';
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
import { Segmented } from '../../forge-theme/Segmented';
import { EmptyState } from '../../forge-theme/EmptyState';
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
  const [menu, setMenu] = useState<RectCords>();
  const imageUrl = item.screenshotUrl
    ? mxcUrlToHttp(mx, item.screenshotUrl, useAuthentication) ?? undefined
    : undefined;

  return (
    <div className={css.Item}>
      <div className={css.ItemHead}>
        <div className={css.RowLabel}>
          <span className={css.Label}>
            {mx.getUser(item.userId)?.displayName || item.userId}{' '}
            <span className={css.Tag} data-tone={item.type === 'bug' ? 'danger' : undefined}>
              {feedbackTypeLabel(item.type)}
            </span>
          </span>
          <span className={css.Hint}>
            {item.userId} ·{' '}
            {new Date(item.createdAt).toLocaleString(getLanguage() === 'en' ? 'en' : 'pt-BR', {
              dateStyle: 'medium',
              timeStyle: 'short',
            })}
          </span>
        </div>
        <div className={css.ItemActions}>
          <Button
            size="300"
            radii="300"
            variant="Secondary"
            fill="Soft"
            outlined
            onClick={() => act(() => api.setDone(item.id, !item.doneAt))}
          >
            <Text size="B300">
              {item.doneAt ? tr('feedback.reopen', 'Reopen') : tr('feedback.done', 'Done')}
            </Text>
          </Button>
          <TipIconButton
            label={tr('feedback.more', 'More')}
            size="300"
            radii="300"
            variant="Surface"
            aria-haspopup="menu"
            onClick={(evt: React.MouseEvent<HTMLButtonElement>) =>
              setMenu(evt.currentTarget.getBoundingClientRect())
            }
          >
            <Ellipsis size={16} aria-hidden />
          </TipIconButton>
          <PopOut
            anchor={menu}
            offset={4}
            position="Bottom"
            align="End"
            content={
              <FocusTrap
                focusTrapOptions={{
                  initialFocus: false,
                  onDeactivate: () => setMenu(undefined),
                  clickOutsideDeactivates: true,
                  escapeDeactivates: stopPropagation,
                }}
              >
                <Menu style={{ padding: config.space.S100 }}>
                  <MenuItem
                    size="300"
                    radii="300"
                    variant="Critical"
                    fill="None"
                    onClick={() => {
                      setMenu(undefined);
                      setDeleting(true);
                    }}
                  >
                    <Text size="T300">{tr('feedback.delete', 'Delete')}</Text>
                  </MenuItem>
                </Menu>
              </FocusTrap>
            }
          />
        </div>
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
  const shown = showDone ? done : open;

  return (
    <Box direction="Column" gap="300">
      <Box direction="Column" gap="100">
        <h2 className={GroupTitle}>{tr('feedback.title', 'Help & feedback')}</h2>
        <p className={GroupHint}>
          {tr(
            'feedback.inbox_explained',
            'What people send from Help & feedback (the link at the bottom of Overview) and from Settings > Help. Only admins see this list. The sender is not told when you mark it done.'
          )}
        </p>
      </Box>
      {error && (
        <Text size="T200" role="alert" style={{ color: color.Critical.Main }}>
          <b>{error}</b>
        </Text>
      )}
      <Box>
        <Segmented<'open' | 'done'>
          label={tr('feedback.show', 'Show')}
          value={showDone ? 'done' : 'open'}
          onChange={(value) => setShowDone(value === 'done')}
          options={[
            {
              value: 'open',
              name: tr('feedback.open_count', 'Open ({{count}})', { count: open.length }),
            },
            {
              value: 'done',
              name: tr('feedback.done_count', 'Done ({{count}})', { count: done.length }),
            },
          ]}
        />
      </Box>
      {!items && !error && (
        <Box justifyContent="Center" style={{ padding: config.space.S400 }}>
          <Spinner variant="Secondary" />
        </Box>
      )}
      {items && shown.length === 0 && (
        <EmptyState
          icon={Icons.Inbox}
          title={
            showDone
              ? tr('feedback.none_done', 'Nothing marked done yet')
              : tr('feedback.none_open', 'Nothing open')
          }
        >
          {showDone
            ? tr('feedback.none_done_body', 'What you mark as done moves here.')
            : tr(
                'feedback.none_open_body',
                'When someone reports a bug or sends an idea, it shows here.'
              )}
        </EmptyState>
      )}
      {shown.length > 0 && (
        <div className={css.GroupRows}>
          {shown.map((item) => (
            <FeedbackRow key={item.id} item={item} act={act} />
          ))}
        </div>
      )}
    </Box>
  );
}
