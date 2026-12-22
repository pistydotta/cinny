import React, { FormEventHandler, useId, useState } from 'react';
import type { Room } from 'matrix-js-sdk/lib/models/room';
import { Input, Switch, TextArea } from 'folds';
import { Hash, Lock, Plus, Users, Volume2 } from 'lucide-react';
import { useMatrixClient } from '../../hooks/useMatrixClient';
import { useCapabilities } from '../../hooks/useCapabilities';
import { useAlive } from '../../hooks/useAlive';
import { useToast } from '../../components/toast';
import { getMemberDisplayName } from '../../utils/room';
import { getMxIdLocalPart } from '../../utils/matrix';
import { createRoom, CreateRoomAccess, CreateRoomType } from '../../components/create-room';
import { RoomType } from '../../../types/matrix/room';
import { ApiError, createApiRequest } from '../../utils/blazeroomApi';
import { RoomFormActions } from '../create-room/RoomFormActions';
import { Segmented } from '../forge-theme/Segmented';
import { tr } from '../translation/tr';
import { createServerRoom } from './serverRoomApi';
import { MemberPicker } from './MemberPicker';
import * as css from './spaceRoomForm.css';

type SpaceRoomFormProps = {
  space: Room;
  type: CreateRoomType;
  onTypeChange: (type: CreateRoomType) => void;
  onCancel: () => void;
  onCreate: (roomId: string) => void;
};

export function SpaceRoomForm({
  space,
  type,
  onTypeChange,
  onCancel,
  onCreate,
}: SpaceRoomFormProps) {
  const mx = useMatrixClient();
  const alive = useAlive();
  const toast = useToast();
  const id = useId();
  const roomVersion = useCapabilities()['m.room_versions']?.default ?? '10';
  const voice = type === CreateRoomType.VoiceRoom;
  const [onlyPicked, setOnlyPicked] = useState(false);
  const [picked, setPicked] = useState<ReadonlySet<string>>(new Set());
  const [showTopic, setShowTopic] = useState(false);
  const [encryption, setEncryption] = useState(true);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string>();
  const [pendingJoin, setPendingJoin] = useState<string>();
  const disabled = loading || !!pendingJoin;

  const handleSubmit: FormEventHandler<HTMLFormElement> = async (event) => {
    event.preventDefault();
    if (loading) return;
    const form = event.currentTarget;
    const name = (form.nameInput as HTMLInputElement).value.trim();
    const topic =
      (form.topicTextArea as HTMLTextAreaElement | undefined)?.value.trim() || undefined;
    if (!name) return;

    setLoading(true);
    setError(undefined);
    let roomId = pendingJoin;
    let notInvited: string[] = [];
    try {
      const invite = [...picked];
      if (!roomId) {
        const created = await createServerRoom(
          createApiRequest(() => mx.getAccessToken()),
          space.roomId,
          {
            name,
            topic,
            voice,
            private: onlyPicked,
            encryption,
            invite,
          }
        );
        roomId = created?.roomId;
        notInvited = created?.notInvited ?? [];
      }
      if (roomId) {
        // The API already joined us to private rooms.
        if (!onlyPicked) {
          setPendingJoin(roomId);
          await mx.joinRoom(roomId);
        }
      } else {
        roomId = await createRoom(mx, {
          version: roomVersion,
          type: voice ? RoomType.Call : undefined,
          parent: space,
          access: onlyPicked ? CreateRoomAccess.Private : CreateRoomAccess.Restricted,
          name,
          topic,
          encryption,
          knock: false,
          allowFederation: false,
        });
        // A failed individual invite shouldn't hide the new room.
        if (onlyPicked) {
          const results = await Promise.allSettled(
            invite.map((userId) => mx.invite(roomId, userId))
          );
          notInvited = invite.filter((_, i) => results[i].status === 'rejected');
        }
      }
    } catch (err) {
      if (roomId) {
        setError(tr('create_room.join_failed', 'Room created. Try joining it again.'));
      } else if (err instanceof ApiError && err.status === 403 && err.code === 'cannot_create') {
        setError(
          tr('create_room.denied', 'You do not have permission to create rooms in this server.')
        );
      } else if (err instanceof ApiError && err.code === 'not_in_server') {
        setError(
          tr('create_room.not_in_server', 'Some picked people have left the server. Pick again.')
        );
      } else if (err instanceof ApiError && err.code === 'invalid_room') {
        setError(tr('create_room.invalid', 'Check the room details and selected members.'));
      } else {
        setError(
          tr(
            'create_room.failed',
            'Could not create the room. Check your connection and try again.'
          )
        );
      }
      setLoading(false);
      return;
    }
    // The room exists either way; say who still needs an invite, so nobody is left out unseen.
    if (notInvited.length) {
      const names = notInvited.map(
        (userId) => getMemberDisplayName(space, userId) ?? getMxIdLocalPart(userId) ?? userId
      );
      toast(
        tr(
          'create_room.not_invited',
          'Room created, but these people were not invited: {{names}}. Invite them from the room.',
          { names: names.join(', ') }
        ),
        'Critical'
      );
    }
    if (alive()) onCreate(roomId);
  };

  const typeLabel = tr('create_room.type', 'Type');
  const accessLabel = tr('create_room.who_can_see', 'Who can see it');
  const NameIcon = voice ? Volume2 : Hash;

  return (
    <form className={css.Form} onSubmit={handleSubmit}>
      <div className={css.Field}>
        <span className={css.Label}>{typeLabel}</span>
        <div className={css.Type}>
          <Segmented<CreateRoomType>
            label={typeLabel}
            disabled={disabled}
            value={type}
            onChange={onTypeChange}
            options={[
              {
                value: CreateRoomType.TextRoom,
                name: (
                  <>
                    <Hash size={16} aria-hidden />
                    {tr('create_room.text', 'Text')}
                  </>
                ),
              },
              {
                value: CreateRoomType.VoiceRoom,
                name: (
                  <>
                    <Volume2 size={16} aria-hidden />
                    {tr('create_room.voice', 'Voice')}
                  </>
                ),
              },
            ]}
          />
        </div>
      </div>
      <div className={css.Field}>
        <label className={css.Label} htmlFor={id}>
          {tr('create_room.name', 'Name')}
        </label>
        <Input
          id={id}
          required
          pattern=".*\S.*"
          maxLength={255}
          before={<NameIcon size={16} aria-hidden />}
          name="nameInput"
          data-initial-focus
          size="400"
          variant="SurfaceVariant"
          radii="400"
          autoComplete="off"
          disabled={disabled}
        />
      </div>
      <div className={css.Field}>
        <span className={css.Label}>{accessLabel}</span>
        <Segmented<'all' | 'picked'>
          label={accessLabel}
          disabled={disabled}
          value={onlyPicked ? 'picked' : 'all'}
          onChange={(value) => setOnlyPicked(value === 'picked')}
          options={[
            {
              value: 'all',
              name: (
                <>
                  <Users size={16} aria-hidden />
                  {tr('create_room.everyone', 'Everyone on the server')}
                </>
              ),
            },
            {
              value: 'picked',
              name: (
                <>
                  <Lock size={16} aria-hidden />
                  {tr('create_room.only_picked', 'Only people I pick')}
                </>
              ),
            },
          ]}
        />
        <span className={css.Hint}>
          {onlyPicked
            ? tr(
                'create_room.only_picked_desc',
                'Hidden from the rest of the server. You can invite more people later.'
              )
            : tr('create_room.everyone_desc', 'Everyone on the server is always in this room.')}
        </span>
      </div>
      {onlyPicked && (
        <MemberPicker space={space} picked={picked} onChange={setPicked} disabled={disabled} />
      )}
      {showTopic ? (
        <div className={css.Field}>
          <label className={css.Label} htmlFor={`${id}-topic`}>
            {tr('create_room.topic', 'Description (optional)')}
          </label>
          <TextArea
            id={`${id}-topic`}
            autoFocus
            name="topicTextArea"
            maxLength={1000}
            size="400"
            variant="SurfaceVariant"
            radii="400"
            disabled={disabled}
          />
        </div>
      ) : (
        <button
          type="button"
          className={css.AddTopic}
          onClick={() => setShowTopic(true)}
          disabled={disabled}
        >
          <Plus size={16} aria-hidden />
          {tr('create_room.add_topic', 'Add description')}
        </button>
      )}
      <label className={css.Encryption} htmlFor={`${id}-switch`}>
        <span className={css.Details}>
          <span id={`${id}-encryption`}>
            {tr('create_room.encryption', 'End-to-end encryption')}
          </span>
          <span className={css.Hint} id={`${id}-hint`}>
            {encryption
              ? tr(
                  'create_room.encrypted_hint',
                  'Only members can read messages. Webhooks require an unencrypted room.'
                )
              : tr(
                  'create_room.unencrypted_hint',
                  'Suitable for bots and integrations. Messages are not end-to-end encrypted. Existing server and member access rules still apply.'
                )}
          </span>
        </span>
        <Switch
          id={`${id}-switch`}
          variant="Primary"
          value={encryption}
          onChange={setEncryption}
          disabled={disabled}
          aria-labelledby={`${id}-encryption`}
          aria-describedby={`${id}-hint`}
        />
      </label>
      {error && (
        <span role="alert" className={css.Error}>
          {error}
        </span>
      )}
      <RoomFormActions onCancel={onCancel} loading={loading} retryJoin={!!pendingJoin} />
    </form>
  );
}
