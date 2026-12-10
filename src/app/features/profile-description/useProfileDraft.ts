import { useCallback, useEffect, useMemo, useState } from 'react';
import { useMatrixClient } from '../../hooks/useMatrixClient';
import { useUserProfile } from '../../hooks/useUserProfile';
import { AsyncStatus, useAsyncCallback } from '../../hooks/useAsyncCallback';
import { getMxIdLocalPart } from '../../utils/matrix';
import { DESCRIPTION_FIELD } from './profileDescription';
import { useUserDescription } from './useUserDescription';
import { canSaveProfile, profileChanges } from './profileDraft';

// The display name and description as typed in Settings > Account, saved together by the
// settings save bar.
export const useProfileDraft = (userId: string) => {
  const mx = useMatrixClient();
  const profile = useUserProfile(userId);
  const savedName = profile.displayName ?? getMxIdLocalPart(userId) ?? userId;
  const loadedDescription = useUserDescription(userId);
  const [writtenDescription, setWrittenDescription] = useState<string>();
  const savedDescription = writtenDescription ?? loadedDescription;

  const [name, setName] = useState(savedName);
  const [description, setDescription] = useState(savedDescription ?? '');

  useEffect(() => setName(savedName), [savedName]);
  useEffect(() => {
    if (savedDescription !== undefined) setDescription(savedDescription);
  }, [savedDescription]);

  const changes = useMemo(
    () => profileChanges({ name: savedName, description: savedDescription }, { name, description }),
    [savedName, savedDescription, name, description]
  );

  const [saveState, write] = useAsyncCallback(
    useCallback(async () => {
      if (changes.name !== undefined) await mx.setDisplayName(changes.name);
      if (changes.description !== undefined) {
        if (changes.description) {
          await mx.setExtendedProfileProperty(DESCRIPTION_FIELD, changes.description);
        } else await mx.deleteExtendedProfileProperty(DESCRIPTION_FIELD);
        setWrittenDescription(changes.description);
      }
    }, [mx, changes])
  );

  const saving = saveState.status === AsyncStatus.Loading;
  // A failure shows in the save bar, from saveState.
  const save = useCallback(() => {
    if (!saving) write().catch(() => undefined);
  }, [saving, write]);

  const undo = useCallback(() => {
    setName(savedName);
    setDescription(savedDescription ?? '');
  }, [savedName, savedDescription]);

  return {
    name,
    setName,
    description,
    setDescription,
    descriptionLoaded: savedDescription !== undefined,
    changed: Object.keys(changes).length > 0,
    canSave: canSaveProfile({ name, description }),
    saving,
    failed: saveState.status === AsyncStatus.Error,
    save,
    undo,
  };
};

export type ProfileDraft = ReturnType<typeof useProfileDraft>;
