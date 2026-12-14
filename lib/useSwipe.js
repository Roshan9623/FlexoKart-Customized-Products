"use client";

import { useRef, useState } from "react";

// Touch-swipe helper for sliders (hero banner, product photos).
//  - follows the finger while dragging (dragX, in px)
//  - decides left/right swipe only if the movement is mostly horizontal, so
//    normal up/down page scrolling keeps working
// Put `style={{ touchAction: "pan-y" }}` on the swipeable container.
export default function useSwipe({ onSwipeLeft, onSwipeRight, threshold = 45 } = {}) {
  const start = useRef(null);
  const axis = useRef(null); // "x" | "y" | null
  const [dragX, setDragX] = useState(0);
  const [dragging, setDragging] = useState(false);

  const reset = () => {
    start.current = null;
    axis.current = null;
    setDragging(false);
    setDragX(0);
  };

  const handlers = {
    onTouchStart: (e) => {
      const t = e.touches[0];
      start.current = { x: t.clientX, y: t.clientY };
      axis.current = null;
    },
    onTouchMove: (e) => {
      if (!start.current) return;
      const t = e.touches[0];
      const dx = t.clientX - start.current.x;
      const dy = t.clientY - start.current.y;
      if (!axis.current && (Math.abs(dx) > 8 || Math.abs(dy) > 8)) {
        axis.current = Math.abs(dx) > Math.abs(dy) ? "x" : "y";
      }
      if (axis.current === "x") {
        setDragging(true);
        setDragX(dx);
      }
    },
    onTouchEnd: () => {
      if (axis.current === "x") {
        if (dragX <= -threshold) onSwipeLeft?.();
        else if (dragX >= threshold) onSwipeRight?.();
      }
      reset();
    },
    onTouchCancel: reset,
  };

  return { handlers, dragX, dragging };
}


// this is new file for phone finger swap 26-11-2026 