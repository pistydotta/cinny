import { useSyncExternalStore } from 'react';
import { CallEmbed } from '../plugins/call';
import type { VoiceStore } from '../../element-call/voiceVolume';
import { createSpeakersFeed, SpeakersFeed } from '../features/call-speakers/speakersFeed';

// Read from LiveKit inside the call page, not from the tiles' CSS: see speakersFeed.ts.
const feeds = new WeakMap<CallEmbed, SpeakersFeed>();

const feedFor = (callEmbed: CallEmbed): SpeakersFeed => {
  let feed = feeds.get(callEmbed);
  if (!feed) {
    feed = createSpeakersFeed(() => {
      const win = callEmbed.iframe.contentWindow as { blazeroomVoices?: VoiceStore } | null;
      return win?.blazeroomVoices?.speakers?.();
    });
    feeds.set(callEmbed, feed);
  }
  return feed;
};

export const useCallSpeakers = (callEmbed: CallEmbed): Set<string> => {
  const feed = feedFor(callEmbed);
  return useSyncExternalStore(feed.subscribe, feed.get);
};
