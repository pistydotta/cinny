import { useState, useCallback, useRef, useEffect } from 'react';
import { RectCords } from 'folds';

// PopOut places the card once, for the height it opens with. A card that grows afterwards (a
// confirm, a notice that had to be fetched) would run off the screen, so a new height places it again.
export const useCardAnchor = (cords: RectCords) => {
  const [anchor, setAnchor] = useState(cords);
  const latest = useRef(cords);
  latest.current = cords;
  useEffect(() => setAnchor(cords), [cords]);

  const observer = useRef<ResizeObserver>();
  const cardRef = useCallback((card: HTMLElement | null) => {
    observer.current?.disconnect();
    if (!card) return;
    let height = card.offsetHeight;
    observer.current = new ResizeObserver(() => {
      if (card.offsetHeight === height) return;
      height = card.offsetHeight;
      // Field by field: a DOMRect's are getters, which a spread leaves behind.
      const { x, y, width, height: h } = latest.current;
      setAnchor({ x, y, width, height: h });
    });
    observer.current.observe(card);
  }, []);

  return { anchor, cardRef };
};
