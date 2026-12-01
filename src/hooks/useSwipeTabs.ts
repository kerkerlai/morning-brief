import { useCallback, useRef, useState, type TouchEvent } from 'react';

interface UseSwipeTabsOptions {
  onSwipeLeft: () => void;
  onSwipeRight: () => void;
  canSwipeLeft: boolean;
  canSwipeRight: boolean;
}

const MIN_SWIPE_DISTANCE = 54;
const HORIZONTAL_INTENT_RATIO = 1.35;

export function useSwipeTabs({
  onSwipeLeft,
  onSwipeRight,
  canSwipeLeft,
  canSwipeRight,
}: UseSwipeTabsOptions) {
  const startPoint = useRef<{ x: number; y: number } | null>(null);
  const gestureLock = useRef<'horizontal' | 'vertical' | null>(null);
  const [dragOffset, setDragOffset] = useState(0);

  const onTouchStart = useCallback((event: TouchEvent<HTMLElement>) => {
    if (event.touches.length !== 1) return;
    const touch = event.touches[0];
    startPoint.current = { x: touch.clientX, y: touch.clientY };
    gestureLock.current = null;
    setDragOffset(0);
  }, []);

  const onTouchMove = useCallback(
    (event: TouchEvent<HTMLElement>) => {
      if (!startPoint.current || event.touches.length !== 1) return;
      const touch = event.touches[0];
      const dx = touch.clientX - startPoint.current.x;
      const dy = touch.clientY - startPoint.current.y;

      if (!gestureLock.current) {
        if (Math.abs(dx) < 12 && Math.abs(dy) < 12) return;
        if (Math.abs(dx) > Math.abs(dy) * HORIZONTAL_INTENT_RATIO) {
          gestureLock.current = 'horizontal';
        } else {
          gestureLock.current = 'vertical';
          return;
        }
      }

      if (gestureLock.current !== 'horizontal') return;

      // Apply soft editorial resistance so vertical scrolling is untouched and edges feel natural
      const isPullingBlockedEdge =
        (dx < 0 && !canSwipeLeft) || (dx > 0 && !canSwipeRight);
      const dampened = isPullingBlockedEdge ? dx * 0.12 : dx * 0.28;
      setDragOffset(Math.max(-32, Math.min(32, dampened)));
    },
    [canSwipeLeft, canSwipeRight],
  );

  const onTouchEnd = useCallback(
    (event: TouchEvent<HTMLElement>) => {
      if (!startPoint.current) return;
      const touch = event.changedTouches[0];
      const dx = touch.clientX - startPoint.current.x;
      const dy = touch.clientY - startPoint.current.y;

      const wasHorizontal =
        gestureLock.current === 'horizontal' ||
        (Math.abs(dx) >= MIN_SWIPE_DISTANCE &&
          Math.abs(dx) > Math.abs(dy) * HORIZONTAL_INTENT_RATIO);

      startPoint.current = null;
      gestureLock.current = null;
      setDragOffset(0);

      if (!wasHorizontal || Math.abs(dx) < MIN_SWIPE_DISTANCE) return;

      if (dx < 0 && canSwipeLeft) {
        onSwipeLeft();
      } else if (dx > 0 && canSwipeRight) {
        onSwipeRight();
      }
    },
    [canSwipeLeft, canSwipeRight, onSwipeLeft, onSwipeRight],
  );

  const onTouchCancel = useCallback(() => {
    startPoint.current = null;
    gestureLock.current = null;
    setDragOffset(0);
  }, []);

  return {
    dragOffset,
    swipeHandlers: {
      onTouchStart,
      onTouchMove,
      onTouchEnd,
      onTouchCancel,
    },
  };
}
