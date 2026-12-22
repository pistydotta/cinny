import { describe, expect, it } from 'vitest';
import { CREATED_BY, roomRequester, shownCreator } from './createdBy';
import { HIDDEN } from './hiddenMember';
import { hidesMembershipLine } from './membershipLine';

type Content = Record<string, unknown>;
const T0 = 1_000_000;
let nextId = 0;
const event = (
  type: string,
  sender: string,
  stateKey: string,
  content: Content,
  { ts = T0, prev = {} }: { ts?: number; prev?: Content } = {}
) => {
  nextId += 1;
  const id = `$${nextId}`;
  return {
    getId: () => id,
    getType: () => type,
    getSender: () => sender,
    getStateKey: () => stateKey,
    getContent: () => content,
    getPrevContent: () => prev,
    getTs: () => ts,
  };
};
type Event = ReturnType<typeof event>;
const member = (sender: string, target: string, content: Content, opts = {}) =>
  event('m.room.member', sender, target, content, opts);

const room = (state: Event[], timeline: Event[] = [], members: Record<string, Content> = {}) => ({
  currentState: {
    getStateEvents: (type: string, key: string) =>
      state.find((e) => e.getType() === type && e.getStateKey() === key) ?? null,
  },
  getMember: (id: string) =>
    members[id] ? { events: { member: { getContent: () => members[id] } } } : null,
  getTimelineForEvent: () => ({ getEvents: () => timeline }),
});

const create = event('m.room.create', '@ana', '', { room_version: '12' });
const createdBy = (userId: unknown, sender = '@ana') =>
  event(CREATED_BY, sender, '', { user_id: userId });

describe('who created the room', () => {
  it('names who asked, over the account that created it', () => {
    expect(shownCreator(room([create, createdBy('@bruno')]))).toBe('@bruno');
    expect(roomRequester(room([create, createdBy('@bruno')]))).toBe('@bruno');
  });

  it('falls back to the creator', () => {
    expect(shownCreator(room([create]))).toBe('@ana');
    expect(shownCreator(room([create, createdBy(7)]))).toBe('@ana');
    expect(roomRequester(room([create, createdBy('@ana')]))).toBeUndefined();
    expect(shownCreator(room([]))).toBeUndefined();
  });

  it('ignores a claim someone else wrote later', () => {
    expect(shownCreator(room([create, createdBy('@caio', '@caio')]))).toBe('@ana');
  });
});

describe('hidden superadmin lines', () => {
  const join = member('@admin', '@admin', { membership: 'join', [HIDDEN]: true });
  const leave = member('@admin', '@admin', { membership: 'leave', [HIDDEN]: true });

  it('hides their join and leave, and shows a normal one', () => {
    expect(hidesMembershipLine(room([create]), join)).toBe(true);
    expect(hidesMembershipLine(room([create]), leave)).toBe(true);
    expect(hidesMembershipLine(room([create]), member('@d', '@d', { membership: 'join' }))).toBe(
      false
    );
  });

  it('hides them being taken out, but not a ban', () => {
    const prev = { membership: 'join', [HIDDEN]: true };
    const out = (membership: string) => member('@ana', '@admin', { membership }, { prev });
    expect(hidesMembershipLine(room([create]), out('leave'))).toBe(true);
    expect(hidesMembershipLine(room([create]), out('ban'))).toBe(false);
  });

  it('shows the kick they made', () => {
    const kick = member('@admin', '@d', { membership: 'leave' }, { prev: { membership: 'join' } });
    expect(hidesMembershipLine(room([create], [join, kick, leave]), kick)).toBe(false);
  });

  it('hides the invite that let them in, by what they did next', () => {
    const invite = member('@ana', '@admin', { membership: 'invite' });
    const other = member('@d', '@d', { membership: 'join' });
    const later = member('@admin', '@admin', { membership: 'join' });
    expect(hidesMembershipLine(room([create], [invite, other, join, leave]), invite)).toBe(true);
    // A visible join answers this invite, even if they came back hidden afterwards.
    const visible = room([create], [invite, later, join], { '@admin': join.getContent() });
    expect(hidesMembershipLine(visible, invite)).toBe(false);
    // The answer isn't in this part of the timeline: their current membership tells.
    const split = room([create], [invite], { '@admin': join.getContent() });
    expect(hidesMembershipLine(split, invite)).toBe(true);
    expect(hidesMembershipLine(room([create], [invite]), invite)).toBe(false);
  });
});

describe('the owner account setting a room up', () => {
  const asked = room([create, createdBy('@bruno')]);
  const line = (sender: string, target: string, membership: string, ts = T0 + 2000) =>
    member(sender, target, { membership }, { ts });

  it('hides its join, invites and leave right after creation', () => {
    expect(hidesMembershipLine(asked, line('@ana', '@ana', 'join'))).toBe(true);
    expect(hidesMembershipLine(asked, line('@ana', '@bruno', 'invite'))).toBe(true);
    expect(hidesMembershipLine(asked, line('@ana', '@ana', 'leave'))).toBe(true);
  });

  it('keeps everyone else, kicks, and anything later', () => {
    expect(hidesMembershipLine(asked, line('@bruno', '@bruno', 'join'))).toBe(false);
    expect(hidesMembershipLine(asked, line('@bruno', '@d', 'invite'))).toBe(false);
    expect(hidesMembershipLine(asked, line('@ana', '@d', 'leave'))).toBe(false);
    expect(hidesMembershipLine(asked, line('@ana', '@d', 'invite', T0 + 61_000))).toBe(false);
  });

  it('keeps them all in a room people made themselves', () => {
    expect(hidesMembershipLine(room([create]), line('@ana', '@ana', 'join'))).toBe(false);
    expect(
      hidesMembershipLine(room([create, createdBy('@ana')]), line('@ana', '@ana', 'join'))
    ).toBe(false);
  });
});
