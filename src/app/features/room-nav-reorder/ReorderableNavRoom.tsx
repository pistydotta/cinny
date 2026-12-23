import React, { ReactNode, useEffect, useRef, useState } from 'react';
import {
  draggable,
  dropTargetForElements,
} from '@atlaskit/pragmatic-drag-and-drop/element/adapter';
import { combine } from '@atlaskit/pragmatic-drag-and-drop/combine';
import { setCustomNativeDragPreview } from '@atlaskit/pragmatic-drag-and-drop/element/set-custom-native-drag-preview';
import { pointerOutsideOfPreview } from '@atlaskit/pragmatic-drag-and-drop/element/pointer-outside-of-preview';
import {
  attachClosestEdge,
  extractClosestEdge,
} from '@atlaskit/pragmatic-drag-and-drop-hitbox/closest-edge';
import { useMatrixClient } from '../../hooks/useMatrixClient';
import { isNavRoomDragData, NavRoomDragData } from './useRoomNavReorder';
import { DropEdge } from './roomOrder';
import * as css from './ReorderableNavRoom.css';

type ReorderableNavRoomProps = {
  roomId: string;
  parentId: string;
  enabled: boolean;
  children: ReactNode;
};

// Lets a room in the space's room list be dragged above or below its siblings.
export function ReorderableNavRoom({
  roomId,
  parentId,
  enabled,
  children,
}: ReorderableNavRoomProps) {
  const mx = useMatrixClient();
  const ref = useRef<HTMLDivElement>(null);
  const [edge, setEdge] = useState<DropEdge>();
  const [dragging, setDragging] = useState(false);

  useEffect(() => {
    const element = ref.current;
    if (!element || !enabled) return undefined;
    const data: NavRoomDragData = { navRoomId: roomId, parentId };

    return combine(
      draggable({
        element,
        getInitialData: () => data,
        // The browser's own preview is a see-through copy of the row, drawn over the rows it
        // passes. A solid label beside the pointer shows what moves without hiding where.
        onGenerateDragPreview: ({ nativeSetDragImage }) =>
          setCustomNativeDragPreview({
            nativeSetDragImage,
            getOffset: pointerOutsideOfPreview({ x: '12px', y: '8px' }),
            render: ({ container }) => {
              const preview = document.createElement('div');
              preview.className = css.DragPreview;
              preview.textContent = mx.getRoom(roomId)?.name ?? '';
              container.appendChild(preview);
            },
          }),
        onDragStart: () => setDragging(true),
        onDrop: () => setDragging(false),
      }),
      dropTargetForElements({
        element,
        canDrop: ({ source }) =>
          isNavRoomDragData(source.data) &&
          source.data.parentId === parentId &&
          source.data.navRoomId !== roomId,
        getData: ({ input }) =>
          attachClosestEdge(data, { element, input, allowedEdges: ['top', 'bottom'] }),
        onDrag: ({ self }) => {
          const closest = extractClosestEdge(self.data);
          setEdge(closest === 'top' || closest === 'bottom' ? closest : undefined);
        },
        onDragLeave: () => setEdge(undefined),
        onDrop: () => setEdge(undefined),
      })
    );
  }, [mx, roomId, parentId, enabled]);

  return (
    <div
      ref={ref}
      className={css.ReorderableNavRoom}
      data-drop-edge={edge}
      data-dragging={dragging}
    >
      {children}
    </div>
  );
}
