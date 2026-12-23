import type { BridgeMessage } from './androidBridge';

// What a game asks of the Android app while it's on screen. The app knows only these names (see
// "Games" in the blazeroom repo's android/README.md) and ignores any other.
// `back`: the back gesture comes to the page (`gameBack`) instead of leaving it.
export type GameNeed = 'immersive' | 'landscape' | 'awake' | 'back';

const NEEDS: GameNeed[] = ['immersive', 'landscape', 'awake', 'back'];

type Bridge = {
  send: (message: BridgeMessage) => void;
  on: (type: string, handler: (message: BridgeMessage) => void) => () => void;
};

// The page and the match inside it each hold what they need, and the app hears the sum. It's told
// once things settle, so a match that takes over from another doesn't turn the phone back and forth.
export const createGameScreen = (bridge: Bridge) => {
  const held = new Set<GameNeed[]>();
  const backs: (() => void)[] = [];
  let told = '';
  let telling = false;
  let listening = false;

  const tell = () => {
    if (telling) return;
    telling = true;
    queueMicrotask(() => {
      telling = false;
      const all = new Set([...held].flat());
      if (backs.length) all.add('back');
      const needs = NEEDS.filter((need) => all.has(need));
      if (needs.join() === told) return;
      told = needs.join();
      bridge.send({ type: 'gameScreen', needs });
    });
  };

  return {
    hold: (needs: GameNeed[]): (() => void) => {
      const mine = [...needs];
      held.add(mine);
      tell();
      return () => {
        held.delete(mine);
        tell();
      };
    },
    // The last one asking for it answers, so a dialog over a match goes first.
    onBack: (handler: () => void): (() => void) => {
      if (!listening) {
        listening = true;
        bridge.on('gameBack', () => backs.at(-1)?.());
      }
      const mine = () => handler();
      backs.push(mine);
      tell();
      return () => {
        backs.splice(backs.indexOf(mine), 1);
        tell();
      };
    },
  };
};

// Hiding the bars makes the page taller, which could take it out of "short" and bring them back,
// over and over. So once hidden they stay until the page is clearly another shape.
export const STILL_SIDEWAYS = 'screen and (max-height: 600px) and (min-width: 560px)';
export const keepsImmersive = (was: boolean, short: boolean, sideways: boolean): boolean =>
  short || (was && sideways);

const GAME = /^\/games\/[^/]+\//;
const TABLE =
  /^\/games\/(?:(?:poker|truco|fodinha|chess)\/table\/[^/]+|poker\/practice|chess\/computer)\/?$/;

// What a page needs from its address alone: the whole screen in any game held sideways, and a
// screen that stays on at a table, where most of the time goes waiting for the others.
export const pageNeeds = (pathname: string, immersive: boolean): GameNeed[] => {
  const needs: GameNeed[] = [];
  if (immersive && GAME.test(pathname)) needs.push('immersive');
  if (TABLE.test(pathname)) needs.push('awake');
  return needs;
};
