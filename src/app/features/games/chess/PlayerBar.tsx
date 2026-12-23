import React, { ReactNode, useEffect, useRef, useState } from 'react';
import { Avatar, Icon, Icons } from 'folds';
import { useMatrixClient } from '../../../hooks/useMatrixClient';
import { useMediaAuthentication } from '../../../hooks/useMediaAuthentication';
import { mxcUrlToHttp } from '../../../utils/matrix';
import { UserAvatar } from '../../../components/user-avatar';
import { Color, formatClock } from './chessLogic';
import { PieceIcon } from './PieceIcon';
import * as css from './chess.css';

/** A person's display name and avatar, as the room list shows them. */
export function usePerson(userId?: string) {
  const mx = useMatrixClient();
  const useAuthentication = useMediaAuthentication();
  const user = userId ? mx.getUser(userId) : null;
  const name = user?.displayName ?? userId?.replace(/^@|:.*$/g, '') ?? '';
  const avatar = user?.avatarUrl
    ? mxcUrlToHttp(mx, user.avatarUrl, useAuthentication, 80, 80, 'crop') ?? undefined
    : undefined;
  return { name, avatar };
}

/**
 * A clock counting down from `ms`, measured when the view arrived (`since`, performance.now()).
 * `onZero` fires once when a running clock reaches zero.
 */
export function ChessClock({
  ms,
  running,
  since,
  onZero,
  onLow,
}: {
  ms: number;
  running: boolean;
  since: number;
  onZero?: () => void;
  onLow?: () => void;
}) {
  const [now, setNow] = useState(() => performance.now());
  const fired = useRef({ zero: false, low: false });
  useEffect(() => {
    fired.current.zero = false;
    if (ms > 20_000) fired.current.low = false;
  }, [ms, since]);
  useEffect(() => {
    if (!running) return undefined;
    const timer = setInterval(() => setNow(performance.now()), 100);
    return () => clearInterval(timer);
  }, [running]);
  const left = running ? Math.max(0, ms - (now - since)) : ms;
  useEffect(() => {
    if (!running) return;
    if (left <= 0 && !fired.current.zero) {
      fired.current.zero = true;
      onZero?.();
    }
    if (left <= 20_000 && left > 0 && !fired.current.low) {
      fired.current.low = true;
      onLow?.();
    }
  }, [left, running, onZero, onLow]);
  return (
    <div
      className={css.Clock}
      data-running={running}
      data-low={left < 20_000}
      role="timer"
      aria-live="off"
    >
      {running && <Icon size="50" src={Icons.Clock} />}
      <span>{formatClock(left)}</span>
    </div>
  );
}

export function PlayerBar({
  name,
  avatar,
  computer,
  color,
  taken,
  ahead,
  active,
  badge,
  clock,
}: {
  name: string;
  avatar?: string;
  computer?: boolean;
  color: Color;
  // The opponent's pieces this player has taken.
  taken: string[];
  ahead: number;
  active: boolean;
  badge?: ReactNode;
  clock?: ReactNode;
}) {
  const opponent: Color = color === 'white' ? 'black' : 'white';
  return (
    <div className={css.PlayerBar} data-active={active}>
      <span className={css.PlayerAvatar} data-computer={computer}>
        {computer ? (
          <PieceIcon piece="n" color="white" />
        ) : (
          <Avatar size="400" radii="300">
            <UserAvatar
              userId={name}
              src={avatar}
              alt={name}
              renderFallback={() => <Icon size="200" src={Icons.User} filled />}
            />
          </Avatar>
        )}
      </span>
      <div className={css.PlayerInfo}>
        <div className={css.PlayerName}>
          <span className={css.PlayerNameText} title={name}>
            {name}
          </span>
          {badge}
        </div>
        <div className={css.Taken} aria-hidden>
          {taken.map((role, i) => (
            // eslint-disable-next-line react/no-array-index-key
            <span key={`${role}${i}`} className={css.TakenPiece} data-role={role}>
              <PieceIcon piece={role} color={opponent} />
            </span>
          ))}
          {ahead > 0 && <span className={css.Ahead}>+{ahead}</span>}
        </div>
      </div>
      {clock}
    </div>
  );
}
