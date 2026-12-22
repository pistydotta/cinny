import { HIDDEN, isHiddenMember } from './hiddenMember';
import { roomRequester, StateEventLike, StateRoom } from './createdBy';

type TimelineEvent = StateEventLike & {
  getId: () => string | undefined;
  getType: () => string;
  getStateKey: () => string | undefined;
  getPrevContent: () => Record<string, unknown>;
};
type TimelineRoom = StateRoom & {
  getMember: (userId: string) => Parameters<typeof isHiddenMember>[0];
  getTimelineForEvent: (eventId: string) => { getEvents: () => TimelineEvent[] } | null;
};

// The API creates a private room, invites up to 100 people one by one and leaves.
const SETUP_MS = 60_000;

const isHidden = (event: TimelineEvent) => event.getContent()[HIDDEN] === true;

// Getting a superadmin into a closed room takes an invite from someone inside. That event can't
// carry the flag, so it goes by what the person did next.
const invitesHidden = (room: TimelineRoom, event: TimelineEvent): boolean => {
  const userId = event.getStateKey() ?? '';
  const events = room.getTimelineForEvent(event.getId() ?? '')?.getEvents() ?? [];
  const next = events
    .slice(events.indexOf(event) + 1)
    .find((e) => e.getType() === 'm.room.member' && e.getStateKey() === userId);
  return next ? isHidden(next) : isHiddenMember(room.getMember(userId));
};

// The owner's account joining, inviting and leaving while it sets up a room someone else asked for.
const isRoomSetup = (room: TimelineRoom, event: TimelineEvent): boolean => {
  const create = room.currentState.getStateEvents('m.room.create', '');
  if (!create || event.getSender() !== create.getSender() || !roomRequester(room)) return false;
  if (event.getTs() - create.getTs() > SETUP_MS) return false;
  // A kick or a ban is never part of it.
  return event.getContent().membership === 'invite' || event.getStateKey() === event.getSender();
};

/** Whether a membership event stays out of the timeline. */
export const hidesMembershipLine = (room: TimelineRoom, event: TimelineEvent): boolean => {
  if (isHidden(event)) return true;
  const { membership } = event.getContent();
  // Taken out by someone else (leaving a server takes you out of its rooms).
  if (membership === 'leave' && event.getPrevContent()[HIDDEN] === true) return true;
  if (membership === 'invite' && invitesHidden(room, event)) return true;
  return isRoomSetup(room, event);
};
