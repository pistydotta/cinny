import React, { useEffect, useRef } from 'react';
import { Menu, PopOut, Position, RectCords } from 'folds';
import { PERSON_CARD_WIDTH } from '../person-card/personCard.css';
import { useCardAnchor } from '../person-card/useCardAnchor';

export function VoiceMemberPopover({
  anchor,
  position = 'Right',
  onClose,
  children,
}: {
  anchor: RectCords;
  position?: Position;
  onClose: () => void;
  children: React.ReactNode;
}) {
  const menuRef = useRef<HTMLDivElement | null>(null);
  const card = useCardAnchor(anchor);
  useEffect(() => {
    const outside = (event: Event) => {
      if (!menuRef.current?.contains(event.target as Node)) onClose();
    };
    const escape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    document.addEventListener('pointerdown', outside);
    document.addEventListener('keydown', escape, true);
    document.addEventListener('scroll', outside, true);
    window.addEventListener('resize', onClose);
    window.addEventListener('blur', onClose);
    return () => {
      document.removeEventListener('pointerdown', outside);
      document.removeEventListener('keydown', escape, true);
      document.removeEventListener('scroll', outside, true);
      window.removeEventListener('resize', onClose);
      window.removeEventListener('blur', onClose);
    };
  }, [onClose]);
  return (
    <PopOut
      anchor={card.anchor}
      position={position}
      align="Start"
      offset={8}
      style={{ pointerEvents: 'none' }}
      content={
        <Menu
          ref={(menu: HTMLDivElement | null) => {
            menuRef.current = menu;
            card.cardRef(menu);
          }}
          style={{
            width: PERSON_CARD_WIDTH,
            maxWidth: 'calc(100vw - 16px)',
            maxHeight: '70vh',
            overflowY: 'auto',
            pointerEvents: 'auto',
          }}
        >
          {children}
        </Menu>
      }
    />
  );
}
