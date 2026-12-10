import React, { FormEventHandler, useState } from 'react';
import { Box, Button, Icon, Icons, Input, Spinner, Text, color } from 'folds';
import { useMatrixClient } from '../../hooks/useMatrixClient';
import { getMxIdServer } from '../../utils/matrix';
import { ListPanel } from '../forge-theme/ListPanel';
import { expandUserId } from './friendsApi';
import { useFriends, useFriendsApi } from './useFriends';
import { sendErrorMessage, sendSuccessMessage } from './addFriendMessages';
import { tr } from '../translation/tr';
import * as css from './friends.css';

type Feedback = { ok: boolean; text: string };

// "Adicionar amigo": a friend request by username, in the Friends page's side column.
export function AddFriend() {
  const mx = useMatrixClient();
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
    <ListPanel as="form" className={css.Box} onSubmit={handleSubmit}>
      <h2 className={css.BoxTitle}>{tr('friends.add_friend', 'Add friend')}</h2>
      <p className={css.BoxLine}>{tr('friends.add_line', 'By their blazeroom username.')}</p>
      <Box gap="200">
        <Box grow="Yes" style={{ minWidth: 0 }}>
          <Input
            style={{ width: '100%' }}
            name="friendUsername"
            aria-label={tr('friends.username', 'username')}
            placeholder={tr('friends.username', 'username')}
            value={value}
            onChange={(evt) => setValue(evt.currentTarget.value)}
            before={<Icon size="100" src={Icons.User} />}
            size="300"
            variant="SurfaceVariant"
            radii="300"
            autoComplete="off"
            autoCapitalize="none"
            spellCheck={false}
            disabled={sending}
          />
        </Box>
        <Button
          type="submit"
          size="300"
          variant="Primary"
          fill="Solid"
          radii="300"
          disabled={sending || !value.trim()}
          before={sending && <Spinner size="100" variant="Primary" fill="Solid" />}
        >
          <Text size="B300">{tr('friends.send', 'Send')}</Text>
        </Button>
      </Box>
      {feedback && (
        <p
          className={css.Feedback}
          role="status"
          style={{ color: feedback.ok ? color.Success.Main : color.Critical.Main }}
        >
          {feedback.text}
        </p>
      )}
    </ListPanel>
  );
}
