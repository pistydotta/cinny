import { tr } from '../../translation/tr';
import { gameError } from '../table-games/text';
import { Color, Speed, TimeControl } from './chessLogic';

export const speedName = (speed: Speed) =>
  ({
    bullet: tr('chess.speed.bullet', 'Bullet'),
    blitz: tr('chess.speed.blitz', 'Blitz'),
    rapid: tr('chess.speed.rapid', 'Rapid'),
    classical: tr('chess.speed.classical', 'Classical'),
    unlimited: tr('chess.speed.unlimited', 'No clock'),
  }[speed]);

/** A time control in plain words, for people who don't know "10 + 5". */
export function controlExplained(c: TimeControl | null) {
  if (!c) return tr('chess.explain.none', 'No clock: each player takes as long as they like.');
  const vars = { minutes: c.minutes, increment: c.increment };
  if (c.increment === 0)
    return c.minutes === 1
      ? tr(
          'chess.explain.one',
          '1 minute for each player for the whole game. Run out and you lose.'
        )
      : tr(
          'chess.explain.base',
          '{{minutes}} minutes for each player for the whole game. Run out and you lose.',
          vars
        );
  return tr(
    'chess.explain.increment',
    '{{minutes}} minutes for each player, and every move you make gives you {{increment}} seconds back. Run out and you lose.',
    vars
  );
}

export const colorName = (color: Color) =>
  color === 'white' ? tr('chess.white', 'White') : tr('chess.black', 'Black');

/** "White wins", "Draw", "Game aborted". */
export function resultTitle(winner: Color | null, result?: string) {
  if (result === 'aborted') return tr('chess.result.aborted', 'Game aborted');
  if (result === 'abandoned') return tr('chess.result.abandoned', 'Game abandoned');
  if (result === 'cancelled') return tr('chess.result.cancelled', 'Table cancelled');
  if (!winner) return tr('chess.result.draw', 'Draw');
  return winner === 'white'
    ? tr('chess.result.white_wins', 'White wins')
    : tr('chess.result.black_wins', 'Black wins');
}

/** Why it ended: "by checkmate", "by agreement", ... */
export function resultReason(result?: string, drawReason?: string) {
  const reason = result === 'draw' ? drawReason : result;
  return (
    {
      checkmate: tr('chess.reason.checkmate', 'by checkmate'),
      resigned: tr('chess.reason.resigned', 'by resignation'),
      timeout:
        result === 'draw'
          ? tr('chess.reason.timeout_draw', 'time ran out, but the other side can’t mate')
          : tr('chess.reason.timeout', 'on time'),
      stalemate: tr('chess.reason.stalemate', 'by stalemate'),
      insufficient: tr('chess.reason.insufficient', 'by insufficient material'),
      repetition: tr('chess.reason.repetition', 'by threefold repetition'),
      fifty_moves: tr('chess.reason.fifty', 'by the fifty-move rule'),
      agreement: tr('chess.reason.agreement', 'by agreement'),
      aborted: tr('chess.reason.aborted', 'before both sides moved'),
      abandoned: tr('chess.reason.abandoned', 'nobody moved for too long'),
    } as Record<string, string>
  )[reason ?? ''];
}

/** The score line under the move list: 1-0, 0-1, ½-½. */
export function scoreLine(winner: Color | null, result?: string) {
  if (!result || result === 'aborted' || result === 'abandoned' || result === 'cancelled')
    return undefined;
  if (!winner) return '½–½';
  return winner === 'white' ? '1–0' : '0–1';
}

export const chessError = (code?: string) =>
  ({
    already_asked: tr('chess.error.already_asked', 'You already asked in this position.'),
    invalid_clock: tr('chess.error.invalid_clock', 'That time control is not available.'),
  }[code ?? ''] ?? gameError(code));
