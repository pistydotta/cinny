import { describe, expect, it, vi } from 'vitest';
import { NativeBridge, createAndroidBridge } from './androidBridge';
import { createGameScreen, keepsImmersive, pageNeeds } from './gameScreen';

const setUp = () => {
  let deliver: (data: string) => void = () => undefined;
  const postMessage = vi.fn();
  const native: NativeBridge = {
    postMessage,
    addEventListener: (_type, listener) => {
      deliver = (data) => listener({ data });
    },
  };
  const screen = createGameScreen(createAndroidBridge(() => native));
  const sent = () => postMessage.mock.calls.map(([json]) => JSON.parse(json).needs);
  return { screen, postMessage, sent, back: () => deliver('{"type":"gameBack"}') };
};
const settle = () => Promise.resolve();

describe('createGameScreen', () => {
  it('says what a game needs, and when it is over', async () => {
    const { screen, postMessage, sent } = setUp();
    const release = screen.hold(['awake', 'immersive']);
    await settle();
    expect(postMessage).toHaveBeenCalledWith('{"type":"gameScreen","needs":["immersive","awake"]}');
    release();
    await settle();
    expect(sent()).toEqual([['immersive', 'awake'], []]);
  });

  it('adds up what the page and the match need', async () => {
    const { screen, sent } = setUp();
    screen.hold(['immersive']);
    const match = screen.hold(['immersive', 'landscape']);
    await settle();
    match();
    await settle();
    expect(sent()).toEqual([['immersive', 'landscape'], ['immersive']]);
  });

  it('stays quiet when one match takes over from another', async () => {
    const { screen, sent } = setUp();
    const first = screen.hold(['landscape']);
    await settle();
    first();
    screen.hold(['landscape']);
    await settle();
    expect(sent()).toEqual([['landscape']]);
  });

  it('gives back to the last one asking for it', async () => {
    const { screen, sent, back } = setUp();
    const match = vi.fn();
    const dialog = vi.fn();
    const matchOff = screen.onBack(match);
    const dialogOff = screen.onBack(dialog);
    back();
    expect(dialog).toHaveBeenCalledTimes(1);
    expect(match).not.toHaveBeenCalled();
    dialogOff();
    back();
    expect(match).toHaveBeenCalledTimes(1);
    await settle();
    matchOff();
    await settle();
    back();
    expect(match).toHaveBeenCalledTimes(1);
    expect(sent()).toEqual([['back'], []]);
  });

  it('does nothing in a browser', async () => {
    const screen = createGameScreen(createAndroidBridge(() => undefined));
    const release = screen.hold(['immersive']);
    const off = screen.onBack(vi.fn());
    await settle();
    expect(() => {
      release();
      off();
    }).not.toThrow();
    await settle();
  });
});

describe('pageNeeds', () => {
  it('asks for the whole screen in any game held sideways', () => {
    expect(pageNeeds('/games/idle/', true)).toEqual(['immersive']);
    expect(pageNeeds('/games/football/match/x/', true)).toEqual(['immersive']);
    expect(pageNeeds('/games/idle/', false)).toEqual([]);
    expect(pageNeeds('/games/', true)).toEqual([]);
    expect(pageNeeds('/home/', true)).toEqual([]);
  });

  it('keeps the screen on at a table', () => {
    ['poker', 'truco', 'fodinha', 'chess'].forEach((game) => {
      expect(pageNeeds(`/games/${game}/table/abc/`, false)).toEqual(['awake']);
      expect(pageNeeds(`/games/${game}/`, false)).toEqual([]);
    });
    expect(pageNeeds('/games/poker/practice/', true)).toEqual(['immersive', 'awake']);
    expect(pageNeeds('/games/chess/computer/', false)).toEqual(['awake']);
    expect(pageNeeds('/games/poker/tournament/', false)).toEqual([]);
  });
});

describe('keepsImmersive', () => {
  it('starts on a short screen and survives the height the bars gave back', () => {
    expect(keepsImmersive(false, true, true)).toBe(true);
    expect(keepsImmersive(true, false, true)).toBe(true);
    expect(keepsImmersive(false, false, true)).toBe(false);
  });

  it('ends when the phone is upright again', () => {
    expect(keepsImmersive(true, false, false)).toBe(false);
  });
});
