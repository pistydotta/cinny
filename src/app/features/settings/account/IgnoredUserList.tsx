import React, { ChangeEventHandler, FormEventHandler, useCallback, useState } from 'react';
import {
  Box,
  Button,
  Chip,
  Icon,
  IconButton,
  Icons,
  Input,
  Spinner,
  Text,
  color,
  config,
} from 'folds';
import { SettingTile } from '../../../components/setting-tile';
import { useMatrixClient } from '../../../hooks/useMatrixClient';
import { AsyncStatus, useAsyncCallback } from '../../../hooks/useAsyncCallback';
import { isUserId } from '../../../utils/matrix';
import { useIgnoredUsers } from '../../../hooks/useIgnoredUsers';
import { useAlive } from '../../../hooks/useAlive';
import { FieldForm } from '../../settings-shell/settingsShell.css';
import { SettingsRow, SettingsSection } from '../SettingsSection';
import { tr } from '../../translation/tr';

function IgnoreUserInput({ userList }: { userList: string[] }) {
  const mx = useMatrixClient();
  const [userId, setUserId] = useState<string>('');
  const [invalid, setInvalid] = useState(false);
  const alive = useAlive();

  const [ignoreState, ignore] = useAsyncCallback(
    useCallback(
      async (uId: string) => {
        await mx.setIgnoredUsers([...userList, uId]);
      },
      [mx, userList]
    )
  );
  const ignoring = ignoreState.status === AsyncStatus.Loading;

  const handleChange: ChangeEventHandler<HTMLInputElement> = (evt) => {
    const uId = evt.currentTarget.value;
    setUserId(uId);
    setInvalid(false);
  };

  const handleReset = () => {
    setUserId('');
  };

  const handleSubmit: FormEventHandler<HTMLFormElement> = (evt) => {
    evt.preventDefault();
    if (ignoring) return;

    const target = evt.target as HTMLFormElement | undefined;
    const userIdInput = target?.userIdInput as HTMLInputElement | undefined;
    const uId = userIdInput?.value.trim();
    if (!uId) return;

    if (!isUserId(uId)) {
      setInvalid(true);
      return;
    }

    ignore(uId)
      .then(() => {
        if (alive()) {
          setUserId('');
        }
      })
      .catch(() => undefined);
  };

  return (
    <Box direction="Column" gap="100">
      <form className={FieldForm} onSubmit={handleSubmit}>
        <Box direction="Column">
          <Input
            size="300"
            required
            name="userIdInput"
            placeholder={tr('settings.user_example', '@user:server')}
            aria-label={tr('account_settings.matrix_id', 'Matrix ID')}
            value={userId}
            onChange={handleChange}
            variant="Secondary"
            radii="300"
            style={{ paddingRight: config.space.S200 }}
            readOnly={ignoring}
            after={
              userId &&
              !ignoring && (
                <IconButton
                  type="reset"
                  onClick={handleReset}
                  size="300"
                  radii="300"
                  variant="Secondary"
                  aria-label={tr('settings.clear', 'Clear')}
                >
                  <Icon src={Icons.Cross} size="100" />
                </IconButton>
              )
            }
          />
        </Box>
        <Button
          size="300"
          variant="Secondary"
          fill="Soft"
          outlined
          radii="300"
          type="submit"
          disabled={ignoring}
        >
          {ignoring && <Spinner variant="Secondary" size="200" />}
          <Text size="B300">{tr('account_settings.block', 'Block')}</Text>
        </Button>
      </form>
      {(invalid || ignoreState.status === AsyncStatus.Error) && (
        <Text role="alert" size="T200" style={{ color: color.Critical.Main }}>
          {invalid
            ? tr('account_settings.invalid_id', 'That is not an ID. It looks like @name:server.')
            : tr('common.went_wrong', 'Something went wrong. Try again in a moment.')}
        </Text>
      )}
    </Box>
  );
}

function IgnoredUserChip({ userId, userList }: { userId: string; userList: string[] }) {
  const mx = useMatrixClient();
  const [unignoreState, unignore] = useAsyncCallback(
    useCallback(
      () => mx.setIgnoredUsers(userList.filter((uId) => uId !== userId)),
      [mx, userId, userList]
    )
  );

  const handleUnignore = () => unignore();

  const unIgnoring = unignoreState.status === AsyncStatus.Loading;
  return (
    <Chip
      variant="Secondary"
      radii="300"
      aria-label={tr('account_settings.unblock', 'Unblock {{userId}}', { userId })}
      after={
        unIgnoring ? (
          <Spinner variant="Secondary" size="100" />
        ) : (
          <Icon src={Icons.Cross} size="100" />
        )
      }
      onClick={handleUnignore}
      disabled={unIgnoring}
    >
      <Text size="T200" truncate>
        {userId}
      </Text>
    </Chip>
  );
}

export function IgnoredUserList() {
  const ignoredUsers = useIgnoredUsers();

  return (
    <SettingsSection title={tr('settings.section.blocked', 'Blocked people')}>
      <SettingsRow>
        <SettingTile
          title={tr('account_settings.select_user', 'Block someone')}
          description={tr(
            'account_settings.select_user_desc',
            'Type their ID to stop getting messages and invites from them.'
          )}
          after={<IgnoreUserInput userList={ignoredUsers} />}
        />
      </SettingsRow>
      <SettingsRow>
        {ignoredUsers.length > 0 ? (
          <Box wrap="Wrap" gap="200">
            {ignoredUsers.map((userId) => (
              <IgnoredUserChip key={userId} userId={userId} userList={ignoredUsers} />
            ))}
          </Box>
        ) : (
          <Text size="T300" priority="300">
            {tr('account_settings.nobody_blocked', "You haven't blocked anyone.")}
          </Text>
        )}
      </SettingsRow>
    </SettingsSection>
  );
}
