import { describe, expect, it } from 'vitest';
import {
  HIDDEN,
  hiddenJoin,
  isHiddenMember,
  isMeHidden,
  visibleMemberCount,
  visibleMembers,
} from './hiddenMember';

const member = (userId: string, content: Record<string, unknown>) => ({
  userId,
  membership: content.membership as string,
  events: { member: { getContent: () => content } },
});
const ana = member('@ana:local', { membership: 'join' });
const admin = member('@admin:local', hiddenJoin());

describe('hidden members', () => {
  it('goes by the flag in their own membership', () => {
    expect(isHiddenMember(admin)).toBe(true);
    expect(isHiddenMember(ana)).toBe(false);
    expect(isHiddenMember(member('@x:local', { membership: 'join', [HIDDEN]: 'yes' }))).toBe(false);
    expect(isHiddenMember(null)).toBe(false);
    expect(isHiddenMember({ events: {} })).toBe(false);
  });

  it('knows when it is me', () => {
    const room = (myUserId: string) => ({
      myUserId,
      getMember: (id: string) => [ana, admin].find((m) => m.userId === id) ?? null,
    });
    expect(isMeHidden(room('@admin:local'))).toBe(true);
    expect(isMeHidden(room('@ana:local'))).toBe(false);
    expect(isMeHidden(room('@gone:local'))).toBe(false);
    expect(isMeHidden(null)).toBe(false);
  });

  it('leaves them out of the list and of the count', () => {
    const gone = member('@old:local', { membership: 'leave', [HIDDEN]: true });
    expect(visibleMembers([ana, admin])).toEqual([ana]);
    // 5 joined, of which only some are loaded; someone who left isn't in the 5.
    expect(
      visibleMemberCount({ getJoinedMemberCount: () => 5, getMembers: () => [ana, admin, gone] })
    ).toBe(4);
  });
});
