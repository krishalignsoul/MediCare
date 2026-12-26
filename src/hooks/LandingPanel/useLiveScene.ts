"use client";

import { useEffect, useRef, useState, type RefObject } from "react";

interface LiveScene {
  dispose: () => void;
}

/**
 * Starts a 3D scene when its canvas comes near the screen.
 * Gives "still" when the visitor asked for less motion or 3D can't run.
 * Pass a create function that keeps its identity between renders.
 */
export function useLiveScene<T extends LiveScene>(
  canvas: RefObject<HTMLCanvasElement | null>,
  create: (canvas: HTMLCanvasElement, onReady: () => void) => Promise<T>,
) {
  const scene = useRef<T | null>(null);
  const [state, setState] = useState<"loading" | "ready" | "still">("loading");

  useEffect(() => {
    const element = canvas.current;
    if (!element) return;
    let cancelled = false;

    const start = async () => {
      if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
        setState("still");
        return;
      }
      try {
        const made = await create(element, () => {
          if (!cancelled) setState("ready");
        });
        if (cancelled) made.dispose();
        else scene.current = made;
      } catch {
        if (!cancelled) setState("still");
      }
    };

    const watcher = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        watcher.disconnect();
        void start();
      },
      { rootMargin: "120% 0px" },
    );
    watcher.observe(element);

    return () => {
      cancelled = true;
      watcher.disconnect();
      scene.current?.dispose();
      scene.current = null;
    };
  }, [canvas, create]);

  return { scene, state };
}
