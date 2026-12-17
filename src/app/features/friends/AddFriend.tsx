import React, { FormEventHandler, useState } from 'react';
import { AtSign, Copy, Send, UserPlus } from 'lucide-react';
import { Button, Input, Spinner, Text, color } from 'folds';
import { useMatrixClient } from '../../hooks/useMatrixClient';
import { useToast } from '../../components/toast';
import { TipIconButton } from '../tooltips/TipIconButton';
import { getMxIdLocalPart, getMxIdServer } from '../../utils/matrix';
import { expandUserId } from './friendsApi';
import { useFriends, useFriendsApi } from './useFriends';
import { sendErrorMessage, sendSuccessMessage } from './addFriendMessages';
import { tr } from '../translation/tr';
import * as css from './friends.css';

type Feedback = { ok: boolean; text: string };

// "Adicionar amigo": a friend request by username, in the Friends page's side column.
export function AddFriend({ inputRef }: { inputRef: React.Ref<HTMLInputElement> }) {
  const mx = useMatrixClient();
  const toast = useToast();
  const myName = getMxIdLocalPart(mx.getSafeUserId());
  const api = useFriendsApi();
  const { refresh } = useFriends();
  const [value, setValue] = useState('');
  const [sending, setSending] = useState(false);
  const [feedback, setFeedback] = useState<Feedback>();

  const handleSubmit: FormEventHandler<HTMLFormElement> = async (evt) => {
    evt.preventDefault();
    if (sending || !value.trim()) return;
    const userId = expandUserId(value, getMxIdServer(mx.getSafeUserId()) ?? '');
    setSending(true);
    setFeedback(undefined);
    try {
      const result = await api.sendRequest(userId);
      setFeedback({ ok: true, text: sendSuccessMessage(result, userId) });
      setValue('');
    } catch (e) {
      setFeedback({ ok: false, text: sendErrorMessage(e, userId) });
    } finally {
      await refresh();
      setSending(false);
    }
  };

  return (
    <form className={css.Box} onSubmit={handleSubmit}>
      <h2 className={css.BoxTitle}>
        <UserPlus size={21} aria-hidden />
        {tr('friends.add_friend', 'Add friend')}
      </h2>
      <p className={css.BoxLine}>
        {tr('friends.add_line', 'Enter a blazeroom username or full Matrix ID.')}
      </p>
      <Input
        ref={inputRef}
        style={{ width: '100%' }}
        name="friendUsername"
        aria-label={tr('friends.username', 'username')}
        placeholder={tr('friends.username', 'username')}
        value={value}
        onChange={(evt) => {
          setValue(evt.currentTarget.value);
          setFeedback(undefined);
        }}
        before={!value.trimStart().startsWith('@') && <AtSign size={17} aria-hidden />}
        size="400"
        variant="SurfaceVariant"
        radii="300"
        autoComplete="off"
        autoCapitalize="none"
        spellCheck={false}
        disabled={sending}
      />
      <Button
        type="submit"
        size="400"
        variant="Primary"
        fill="Solid"
        radii="300"
        disabled={sending || !value.trim()}
        before={
          sending ? (
            <Spinner size="100" variant="Primary" fill="Solid" />
          ) : (
            <Send size={16} aria-hidden />
          )
        }
      >
        <Text size="B400">{tr('friends.send', 'Send friend request')}</Text>
      </Button>
      {feedback && (
        <p
          className={css.Feedback}
          role="status"
          style={{ color: feedback.ok ? color.Success.Main : color.Critical.Main }}
        >
          {feedback.text}
        </p>
      )}
      {myName && (
        <div className={css.MyId}>
          {tr('friends.my_username', 'Your username')}
          <strong>@{myName}</strong>
          <TipIconButton
            type="button"
            size="300"
            radii="300"
            label={tr('friends.copy_username', 'Copy my username')}
            onClick={async () => {
              try {
                await navigator.clipboard.writeText(`@${myName}`);
                toast(tr('friends.username_copied', 'Username copied'));
              } catch {
                toast(
                  tr('friends.copy_error', 'Could not copy. Select the text to copy it manually.'),
                  'Critical'
                );
              }
            }}
          >
            <Copy size={16} aria-hidden />
          </TipIconButton>
        </div>
      )}
    </form>
  );
}
