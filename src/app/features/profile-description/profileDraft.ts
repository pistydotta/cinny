import { cleanDescription } from './profileDescription';

export type ProfileFields = { name: string; description: string };
export type ProfileChanges = { name?: string; description?: string };

// What a save writes: only the fields that differ from what is saved, the description cleaned
// the way it is stored. An unloaded description (undefined) is left alone.
export const profileChanges = (
  saved: { name: string; description: string | undefined },
  draft: ProfileFields
): ProfileChanges => {
  const changes: ProfileChanges = {};
  if (draft.name !== saved.name) changes.name = draft.name;
  const description = cleanDescription(draft.description);
  if (saved.description !== undefined && description !== saved.description) {
    changes.description = description;
  }
  return changes;
};

// A display name can't be blank; the description can.
export const canSaveProfile = (draft: ProfileFields): boolean => draft.name.trim() !== '';
