"use client";

import { useCallback, useEffect, useRef } from "react";
import Image from "next/image";
import { ASSETS } from "@/constants/assets";
import { useLiveScene } from "@/hooks/LandingPanel/useLiveScene";
import type { OrganName } from "@/lib/landing.types";
import { cn } from "@/lib/utils";

interface OrganViewProps {
  organ: OrganName;
  /** Turning this on makes the organ spin once. */
  active?: boolean;
  sizes?: string;
  /** Give the box a position and a size. */
  className?: string;
}

/** A decorative organ in live 3D. Shows a still picture until the 3D is ready. */
export default function OrganView({ organ, active = true, sizes, className }: OrganViewProps) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const create = useCallback(
    async (element: HTMLCanvasElement, onReady: () => void) => {
      const { createOrganView } = await import("@/lib/organView");
      return createOrganView(element, organ, onReady);
    },
    [organ],
  );
  const { scene, state } = useLiveScene(canvas, create);

  useEffect(() => {
    scene.current?.setActive(active);
  }, [scene, state, active]);

  return (
    <div aria-hidden="true" className={cn("pointer-events-none", className)}>
      <Image
        src={ASSETS.images[organ]}
        alt=""
        width={1000}
        height={1000}
        sizes={sizes}
        className={cn("absolute inset-0 size-full object-contain", state === "ready" && "opacity-0")}
      />
      <canvas ref={canvas} className="absolute inset-0 size-full" />
    </div>
  );
}
