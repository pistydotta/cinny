import { ConditionKind, IPushRules, PushRuleCondition, PushRuleKind } from 'matrix-js-sdk';
import { CALL_KICK_TYPE } from '../call-kick/callKick';

// Element Call sends one of these when someone starts a call, mentioning @room so other
// clients can ring. Under the default push rules that counts as a mention for everyone in
// the room. The "joined the call" line in the chat comes from the call member state
// instead, so silencing these keeps the line without the ping.
export const SILENT_CALL_EVENT_TYPES = [
  'org.matrix.msc4075.rtc.notification',
  'org.matrix.msc4075.call.notify',
  'm.rtc.notification',
  // The chat's line about someone taken out of a call.
  CALL_KICK_TYPE,
];

// The call member state behind "joined/ended the call" matches a room's "All messages" rule,
// which then notifies like a message. Two-person rooms are left to the ring rule (ringRule.ts).
const CALL_MEMBER_TYPE = 'org.matrix.msc3401.call.member';

export type SilentCallRule = {
  ruleId: string;
  conditions: PushRuleCondition[];
};

const typeIs = (type: string): PushRuleCondition => ({
  kind: ConditionKind.EventMatch,
  key: 'type',
  pattern: type,
});

export const SILENT_CALL_RULES: SilentCallRule[] = [
  ...SILENT_CALL_EVENT_TYPES.map((type) => ({
    ruleId: `blazeroom.silent_call.${type}`,
    conditions: [typeIs(type)],
  })),
  {
    ruleId: `blazeroom.silent_call.${CALL_MEMBER_TYPE}`,
    conditions: [typeIs(CALL_MEMBER_TYPE), { kind: ConditionKind.RoomMemberCount, is: '>2' }],
  },
];

export const silentCallRuleBody = (rule: SilentCallRule) => ({
  actions: [],
  conditions: rule.conditions,
});

// The rules the account doesn't have yet. A rule the user turned off stays off.
export const missingSilentCallRules = (pushRules: IPushRules): SilentCallRule[] => {
  const existing = new Set(
    (pushRules.global[PushRuleKind.Override] ?? []).map((rule) => rule.rule_id)
  );
  return SILENT_CALL_RULES.filter((rule) => !existing.has(rule.ruleId));
};
