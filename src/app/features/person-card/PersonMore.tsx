import React, { MouseEventHandler, useCallback, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import FocusTrap from 'focus-trap-react';
import { isKeyHotkey } from 'is-hotkey';
import {
  Box,
  config,
  Icon,
  Icons,
  Line,
  Menu,
  MenuItem,
  PopOut,
  RectCords,
  Spinner,
  Text,
} from 'folds';
import { useMatrixClient } from '../../hooks/useMatrixClient';
import { useIgnoredUsers } from '../../hooks/useIgnoredUsers';
import { AsyncStatus, useAsyncCallback } from '../../hooks/useAsyncCallback';
import { getMxIdServer } from '../../utils/matrix';
import { copyToClipboard } from '../../utils/dom';
import { stopPropagation } from '../../utils/keyboard';
import { getExploreServerPath } from '../../pages/pathUtils';
import { getMatrixToUser } from '../../plugins/matrix-to';
import { useToast } from '../../components/toast';
import { tr } from '../translation/tr';
import * as css from './personCard.css';

// What the old card kept in its Server, Share and "…" chips: copying, the person's server, and
// blocking, one menu away.
export function PersonMore({ userId, onClose }: { userId: string; onClose: () => void }) {
  const mx = useMatrixClient();
  const navigate = useNavigate();
  const toast = useToast();
  const [cords, setCords] = useState<RectCords>();
  const close = () => setCords(undefined);
  const open: MouseEventHandler<HTMLButtonElement> = (evt) =>
    setCords(evt.currentTarget.getBoundingClientRect());

  const self = userId === mx.getSafeUserId();
  const server = getMxIdServer(userId);
  const ownServer = server === getMxIdServer(mx.getSafeUserId());
  const ignoredUsers = useIgnoredUsers();
  const ignored = ignoredUsers.includes(userId);
  const [ignoreState, toggleIgnore] = useAsyncCallback(
    useCallback(async () => {
      const users = ignoredUsers.filter((u) => u !== userId);
      if (!ignored) users.push(userId);
      await mx.setIgnoredUsers(users);
    }, [mx, ignoredUsers, userId, ignored])
  );
  const ignoring = ignoreState.status === AsyncStatus.Loading;

  const copy = (text: string) => {
    copyToClipboard(text);
    toast(tr('person_card.copied', 'Copied'));
    close();
  };

  const item = (label: string, icon: typeof Icons.Link, onClick: () => void, danger = false) => (
    <MenuItem
      size="300"
      radii="300"
      variant={danger ? 'Critical' : 'Surface'}
      fill="None"
      before={<Icon size="100" src={icon} />}
      onClick={onClick}
    >
      <Text size="T300">{label}</Text>
    </MenuItem>
  );

  return (
    <PopOut
      anchor={cords}
      position="Bottom"
      align="Start"
      offset={4}
      content={
        <FocusTrap
          focusTrapOptions={{
            initialFocus: false,
            onDeactivate: close,
            clickOutsideDeactivates: true,
            escapeDeactivates: stopPropagation,
            isKeyForward: (evt: KeyboardEvent) => isKeyHotkey('arrowdown', evt),
            isKeyBackward: (evt: KeyboardEvent) => isKeyHotkey('arrowup', evt),
          }}
        >
          <Menu>
            <Box direction="Column" style={{ padding: config.space.S100 }}>
              {item(tr('person_card.copy_id', 'Copy user ID'), Icons.Link, () => copy(userId))}
              {item(tr('person_card.copy_link', 'Copy profile link'), Icons.Link, () =>
                copy(getMatrixToUser(userId))
              )}
              {server &&
                item(
                  tr('person_card.explore', 'Explore {{server}}', { server }),
                  Icons.Server,
                  () => {
                    navigate(getExploreServerPath(server));
                    close();
                    onClose();
                  }
                )}
              {server &&
                item(
                  tr('person_card.open_server', 'Open {{server}} in the browser', { server }),
                  Icons.External,
                  () => {
                    window.open(`https://${server}`, '_blank');
                    close();
                  },
                  !ownServer
                )}
            </Box>
            {!self && (
              <>
                <Line size="300" />
                <Box direction="Column" style={{ padding: config.space.S100 }}>
                  <MenuItem
                    size="300"
                    radii="300"
                    variant="Critical"
                    fill="None"
                    className={css.Danger}
                    disabled={ignoring}
                    before={
                      ignoring ? (
                        <Spinner size="100" variant="Critical" />
                      ) : (
                        <Icon size="100" src={Icons.Prohibited} />
                      )
                    }
                    onClick={() => {
                      toggleIgnore();
                      close();
                    }}
                  >
                    <Text size="T300">
                      {ignored
                        ? tr('person_card.unblock', 'Unblock')
                        : tr('person_card.block', 'Block')}
                    </Text>
                  </MenuItem>
                </Box>
              </>
            )}
          </Menu>
        </FocusTrap>
      }
    >
      <MenuItem
        size="300"
        radii="300"
        variant="Surface"
        fill="None"
        before={<Icon size="100" src={Icons.HorizontalDots} />}
        after={<Icon size="50" src={Icons.ChevronBottom} />}
        aria-pressed={!!cords}
        onClick={open}
      >
        <Text size="T300" style={{ flexGrow: 1 }}>
          {tr('person_card.more', 'More')}
        </Text>
      </MenuItem>
    </PopOut>
  );
}
