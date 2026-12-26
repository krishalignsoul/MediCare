"use client";

import { useEffect, useState, type RefObject } from "react";

/**
 * Turns the scroll through a tall section into a number from 0 to scenes - 1.
 * active: the scene to show, or -1 while one scene changes into the next.
 * nearest: the scene whose backdrop to show.
 */
export function useStageProgress(
  section: RefObject<HTMLElement | null>,
  scenes: number,
  onProgress: (value: number) => void,
) {
  const [active, setActive] = useState(0);
  const [nearest, setNearest] = useState(0);

  useEffect(() => {
    const read = () => {
      const element = section.current;
      if (!element) return;
      const box = element.getBoundingClientRect();
      const length = box.height - window.innerHeight;
      const value = Math.min(1, Math.max(0, -box.top / length)) * (scenes - 1);
      const scene = Math.floor(value);
      const part = value - scene;
      onProgress(value);
      setNearest(Math.round(value));
      setActive(part < 0.34 ? scene : part > 0.74 ? scene + 1 : -1);
    };
    read();
    window.addEventListener("scroll", read, { passive: true });
    window.addEventListener("resize", read);
    return () => {
      window.removeEventListener("scroll", read);
      window.removeEventListener("resize", read);
    };
  }, [section, scenes, onProgress]);

  return { active, nearest };
}
