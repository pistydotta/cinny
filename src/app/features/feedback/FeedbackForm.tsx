import React, {
  ClipboardEventHandler,
  FormEventHandler,
  useCallback,
  useEffect,
  useRef,
  useState,
} from 'react';
import { Button, Spinner, Text, TextArea, color } from 'folds';
import { CircleCheck, ImagePlus, Send, X } from 'lucide-react';
import { Segmented } from '../forge-theme/Segmented';
import { TipIconButton } from '../tooltips/TipIconButton';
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

const messageHint = (type: FeedbackType) => {
  if (type === 'bug')
    return tr('feedback.bug_hint', 'What happened? How can we reproduce the issue?');
  if (type === 'improvement') return tr('feedback.idea_hint', 'What would you change and why?');
  return tr('feedback.other_hint', 'What would you like to tell the team?');
};

export function FeedbackForm() {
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
  const picker = useRef<HTMLInputElement>(null);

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

  const typeLabel = tr('feedback.type', 'Type');
  const form = useRef<HTMLFormElement>(null);
  // The send button is gone once sent: keep the keyboard where the next step is.
  const another = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (sent) another.current?.focus();
  }, [sent]);

  // Sent: the thanks replaces the form, so an empty form with a faded button doesn't read as
  // something still to do.
  if (sent) {
    return (
      <div className={css.Sent} role="status">
        <CircleCheck className={css.SentIcon} size={32} strokeWidth={1.75} aria-hidden />
        <div className={css.SentText}>
          <strong>{tr('feedback.sent_title', 'Sent. Thank you!')}</strong>
          <span className={css.Hint}>
            {tr('feedback.sent_body', 'The admins read everything that arrives here.')}
          </span>
        </div>
        <Button
          size="300"
          radii="300"
          variant="Secondary"
          fill="Soft"
          outlined
          ref={another}
          onClick={() => setSent(false)}
        >
          <Text size="B300">{tr('feedback.send_another', 'Send another')}</Text>
        </Button>
      </div>
    );
  }

  return (
    <form
      ref={form}
      className={css.Form}
      data-dragging={dragging}
      onSubmit={handleSubmit}
      onPaste={handlePaste}
      onDragOver={(evt) => {
        if (!evt.dataTransfer.types.includes('Files')) return;
        evt.preventDefault();
        if (!sending) setDragging(true);
      }}
      onDragLeave={(evt) => {
        if (!form.current?.contains(evt.relatedTarget as Node | null)) setDragging(false);
      }}
      onDrop={(evt) => {
        const files = Array.from(evt.dataTransfer.files);
        setDragging(false);
        if (files.length === 0) return;
        evt.preventDefault();
        evt.stopPropagation();
        if (!sending) chooseImage(firstImage(files) ?? files[0]);
      }}
    >
      <Segmented
        label={typeLabel}
        options={FEEDBACK_TYPES.map((option) => ({
          value: option,
          name: feedbackTypeLabel(option),
        }))}
        value={type}
        onChange={(option) => {
          if (sending) return;
          setType(option);
          setSent(false);
        }}
      />
      <TextArea
        aria-label={tr('feedback.message', 'Message')}
        size="400"
        variant="Secondary"
        radii="300"
        rows={5}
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
      {body.length > MAX_BODY_LENGTH * 0.8 && (
        <span className={css.Hint}>
          {body.length} / {MAX_BODY_LENGTH}
        </span>
      )}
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
      {image && imageUrl && (
        <div className={css.Preview}>
          <img src={imageUrl} alt={image.name} />
          <div className={css.File}>
            <strong title={image.name}>{image.name}</strong>
            <span className={css.Hint}>{Math.ceil(image.size / 1024)} KB</span>
          </div>
          <TipIconButton
            label={tr('feedback.image_remove', 'Remove image')}
            size="300"
            radii="300"
            variant="Surface"
            disabled={sending}
            onClick={() => {
              setImage(undefined);
              setImageProblem(null);
            }}
          >
            <X size={16} aria-hidden />
          </TipIconButton>
        </div>
      )}
      {imageProblem && (
        <Text role="alert" size="T200" style={{ color: color.Critical.Main }}>
          {screenshotProblemMessage(imageProblem)}
        </Text>
      )}
      {sendState.status === AsyncStatus.Error && (
        <Text role="alert" size="T200" style={{ color: color.Critical.Main }}>
          {feedbackErrorMessage(sendState.error)}
        </Text>
      )}
      <div className={css.Footer}>
        <Button
          type="button"
          size="300"
          radii="300"
          variant="Secondary"
          fill="Soft"
          outlined
          disabled={sending}
          onClick={() => picker.current?.click()}
          before={<ImagePlus size={16} aria-hidden />}
        >
          <Text size="B300">
            {image
              ? tr('feedback.replace', 'Replace image')
              : tr('feedback.add_screenshot', 'Add a screenshot')}
          </Text>
        </Button>
        <span className={css.Hint}>
          {dragging
            ? tr('feedback.drop', 'Drop the image here')
            : tr('feedback.drop_hint', 'or drag or paste one here')}
        </span>
        <Button
          type="submit"
          className={css.Send}
          size="300"
          radii="300"
          variant="Primary"
          fill="Solid"
          disabled={sending || !body.trim()}
          before={
            sending ? (
              <Spinner size="200" variant="Primary" fill="Solid" />
            ) : (
              <Send size={16} aria-hidden />
            )
          }
        >
          <Text size="B300">{tr('feedback.send_title', 'Send feedback')}</Text>
        </Button>
      </div>
    </form>
  );
}
