"use client";

import { useEffect, useRef, useState } from "react";

const WIDTH = 1200;
const MIDDLE = 74;

/** One heartbeat above each moment of the visit. */
export default function PulseLine({ beats }: { beats: number }) {
  const line = useRef<SVGSVGElement>(null);
  const [drawn, setDrawn] = useState(false);

  useEffect(() => {
    const element = line.current;
    if (!element) return;
    const watcher = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        setDrawn(true);
        watcher.disconnect();
      },
      { threshold: 0.6 },
    );
    watcher.observe(element);
    return () => watcher.disconnect();
  }, []);

  const gap = WIDTH / beats;
  const path = Array.from({ length: beats }, (_, i) => {
    const x = i * gap;
    return `H${x + 14} q9 -13 18 0 h9 l6 9 l11 -78 l12 100 l8 -31 h12 q12 -20 24 0`;
  }).join(" ");

  return (
    <svg ref={line} viewBox={`0 0 ${WIDTH} 116`} aria-hidden="true" data-drawn={drawn} className="mc-pulse w-full text-garnet">
      <path d={`M0 ${MIDDLE} ${path} H${WIDTH}`} pathLength={1} fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinejoin="round" />
    </svg>
  );
}
