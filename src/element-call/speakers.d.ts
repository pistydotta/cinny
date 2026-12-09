export const SPEAKING_LEVEL: number;
export const SPEAKING_HOLD_MS: number;

export type SpeakingSample = {
  userId: string;
  micOn?: boolean;
  speaking?: boolean;
  level?: number;
};

export function receivedLevel(
  participant: unknown,
  now?: number,
  perfNow?: number
): number | undefined;

export function createSpeakingTracker(options?: { threshold?: number; hold?: number }): {
  update: (samples: SpeakingSample[], now: number) => readonly string[];
};

export function createSpeakerRegistry(options?: {
  localLevel?: () => number | undefined;
  tracker?: ReturnType<typeof createSpeakingTracker>;
}): {
  observe: (userId: string, slot: object, participant: object | null | undefined) => void;
  speakers: (now?: number, perfNow?: number) => readonly string[];
};
