import React, {
  ClipboardEventHandler,
  FormEventHandler,
  useCallback,
  useState,
  useId,
} from 'react';
import { Box, Button, Spinner, Text, TextArea, color } from 'folds';
import { Bug, Lightbulb, MessageCircle, ImagePlus, Send, Trash2, RefreshCw } from 'lucide-react';
import { SequenceCard } from '../../components/sequence-card';
import { SequenceCardStyle } from '../settings/styles.css';
import { AsyncStatus, useAsyncCallback } from '../../hooks/useAsyncCallback';
import { useAlive } from '../../hooks/useAlive';
import { useMatrixClient } from '../../hooks/useMatrixClient';
import { useObjectURL } from '../../hooks/useObjectURL';
import { getDataTransferFiles } from '../../utils/dom';
import { tr } from '../translation/tr';
import * as css from './feedback.css';
import {
  FEEDBACK_TYPES,
  FeedbackType,
  MAX_BODY_LENGTH,
  ScreenshotProblem,
  checkScreenshot,
  feedbackErrorMessage,
  firstImage,
} from './feedbackApi';
import { useFeedbackApi } from './useFeedbackApi';

export const feedbackTypeLabel = (type: FeedbackType): string => {
  if (type === 'bug') return tr('feedback.type_bug', 'Bug');
  if (type === 'improvement') return tr('feedback.type_improvement', 'Improvement');
  return tr('feedback.type_other', 'Other');
};

const screenshotProblemMessage = (problem: ScreenshotProblem): string =>
  problem === 'too_big'
    ? tr('feedback.image_too_big', 'The image can be up to 10 MB.')
    : tr('feedback.image_not_image', 'That file is not an image.');

const typeIcons = { bug: Bug, improvement: Lightbulb, other: MessageCircle };
const messageHint = (type: FeedbackType) => {
  if (type === 'bug')
    return tr('feedback.bug_hint', 'What happened? How can we reproduce the issue?');
  if (type === 'improvement') return tr('feedback.idea_hint', 'What would you change and why?');
  return tr('feedback.other_hint', 'What would you like to tell the team?');
};

export function FeedbackForm() {
  const field = useId();
  const [dragging, setDragging] = useState(false);
  const mx = useMatrixClient();
  const api = useFeedbackApi();
  const alive = useAlive();

  const [type, setType] = useState<FeedbackType>('bug');
  const [body, setBody] = useState('');
  const [image, setImage] = useState<File>();
  const [imageProblem, setImageProblem] = useState<ScreenshotProblem | null>(null);
  const [sent, setSent] = useState(false);
  const imageUrl = useObjectURL(image);

  const chooseImage = useCallback((file: File) => {
    const problem = checkScreenshot(file);
    setSent(false);
    setImageProblem(problem);
    if (!problem) setImage(file);
  }, []);
  const picker = React.useRef<HTMLInputElement>(null);

  const [sendState, send] = useAsyncCallback<void, unknown, []>(
    useCallback(async () => {
      const screenshotUrl = image
        ? (await mx.uploadContent(image, { name: image.name, type: image.type })).content_uri
        : undefined;
      await api.send({ type, body: body.trim(), screenshotUrl });
    }, [api, mx, type, body, image])
  );
  const sending = sendState.status === AsyncStatus.Loading;

  const handlePaste: ClipboardEventHandler<HTMLFormElement> = (evt) => {
    if (sending) return;
    const pasted = firstImage(getDataTransferFiles(evt.clipboardData) ?? []);
    if (!pasted) return;
    evt.preventDefault();
    chooseImage(pasted);
  };

  const handleSubmit: FormEventHandler<HTMLFormElement> = (evt) => {
    evt.preventDefault();
    if (sending || !body.trim()) return;
    setSent(false);
    // A failure is shown below the form from sendState, and what was typed stays.
    send()
      .then(() => {
        if (!alive()) return;
        setSent(true);
        setBody('');
        setImage(undefined);
        setImageProblem(null);
      })
      .catch(() => undefined);
  };

  return (
    <SequenceCard className={SequenceCardStyle} variant="SurfaceVariant" direction="Column">
      <form className={css.Form} onSubmit={handleSubmit} onPaste={handlePaste}>
        <fieldset className={css.Types} disabled={sending}>
          <legend className={css.Label}>{tr('feedback.type', 'Type')}</legend>
          {FEEDBACK_TYPES.map((option) => {
            const Symbol = typeIcons[option];
            return (
              <label key={option} htmlFor={`${field}-${option}`} className={css.Choice}>
                <input
                  id={`${field}-${option}`}
                  type="radio"
                  name={field}
                  value={option}
                  checked={type === option}
                  onChange={() => {
                    setType(option);
                    setSent(false);
                  }}
                />
                <Symbol aria-hidden size={18} />
                {feedbackTypeLabel(option)}
              </label>
            );
          })}
        </fieldset>
        <div className={css.Group}>
          <div className={css.Line}>
            <label className={css.Label} htmlFor={field}>
              {tr('feedback.message', 'Message')}
            </label>
            <span className={css.Hint}>
              {body.length} / {MAX_BODY_LENGTH}
            </span>
          </div>
          <TextArea
            id={field}
            size="400"
            variant="Secondary"
            radii="300"
            rows={6}
            required
            placeholder={messageHint(type)}
            maxLength={MAX_BODY_LENGTH}
            readOnly={sending}
            value={body}
            onChange={(evt) => {
              setBody(evt.currentTarget.value);
              setSent(false);
            }}
          />
        </div>
        <div className={css.Group}>
          <span className={css.Label}>{tr('feedback.screenshot', 'Screenshot (optional)')}</span>
          <input
            type="file"
            hidden
            accept="image/*"
            ref={picker}
            disabled={sending}
            onChange={(evt) => {
              const input = evt.currentTarget;
              const file = input.files?.[0];
              if (file) chooseImage(file);
              input.value = '';
            }}
          />
          <div
            className={css.Attachment}
            data-dragging={dragging}
            onDragOver={(evt) => {
              evt.preventDefault();
              if (!sending) setDragging(true);
            }}
            onDragLeave={(evt) => {
              if (!evt.currentTarget.contains(evt.relatedTarget as Node | null)) setDragging(false);
            }}
            onDrop={(evt) => {
              evt.preventDefault();
              evt.stopPropagation();
              setDragging(false);
              const files = Array.from(evt.dataTransfer.files);
              const file = firstImage(files) ?? files[0];
              if (!sending && file) chooseImage(file);
            }}
          >
            {image && imageUrl ? (
              <div className={css.Preview}>
                <img src={imageUrl} alt={image.name} />
                <div className={css.File}>
                  <strong title={image.name}>{image.name}</strong>
                  <span className={css.Hint}>{Math.ceil(image.size / 1024)} KB</span>
                  <Box gap="200" wrap="Wrap">
                    <button
                      type="button"
                      className={css.Action}
                      disabled={sending}
                      onClick={() => picker.current?.click()}
                    >
                      <RefreshCw size={15} aria-hidden />
                      {tr('feedback.replace', 'Replace image')}
                    </button>
                    <button
                      type="button"
                      className={css.Action}
                      disabled={sending}
                      onClick={() => {
                        setImage(undefined);
                        setImageProblem(null);
                      }}
                    >
                      <Trash2 size={15} aria-hidden />
                      {tr('feedback.image_remove', 'Remove image')}
                    </button>
                  </Box>
                </div>
              </div>
            ) : (
              <button
                type="button"
                className={css.Drop}
                disabled={sending}
                onClick={() => picker.current?.click()}
              >
                <ImagePlus size={25} strokeWidth={1.7} aria-hidden />
                <span>
                  {dragging
                    ? tr('feedback.drop', 'Drop the image here')
                    : tr('feedback.image_choose', 'Choose image')}
                </span>
                <span className={css.Hint}>
                  {tr('feedback.drop_hint', 'Drag or paste an image up to 10 MB')}
                </span>
              </button>
            )}
          </div>
          {imageProblem && (
            <Text role="alert" size="T200" style={{ color: color.Critical.Main }}>
              {screenshotProblemMessage(imageProblem)}
            </Text>
          )}
        </div>
        {sendState.status === AsyncStatus.Error && (
          <Text role="alert" size="T200" style={{ color: color.Critical.Main }}>
            {feedbackErrorMessage(sendState.error)}
          </Text>
        )}
        <div className={css.Footer}>
          {sent && (
            <Text role="status" size="T300" style={{ color: color.Success.Main }}>
              {tr('feedback.sent', 'Sent. Thank you.')}
            </Text>
          )}
          <Button
            type="submit"
            size="400"
            radii="300"
            variant="Primary"
            disabled={sending || !body.trim()}
            before={
              sending ? (
                <Spinner size="200" variant="Primary" fill="Solid" />
              ) : (
                <Send size={17} aria-hidden />
              )
            }
          >
            <Text size="B400">{tr('feedback.send_title', 'Send feedback')}</Text>
          </Button>
        </div>
      </form>
    </SequenceCard>
  );
}
