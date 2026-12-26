"use client";

import { useRef } from "react";
import Image from "next/image";
import { ASSETS } from "@/constants/assets";
import { useLiveScene } from "@/hooks/LandingPanel/useLiveScene";
import { cn } from "@/lib/utils";

const createScene = async (canvas: HTMLCanvasElement, onReady: () => void) => {
  const { createClinicScene } = await import("@/lib/clinicScene");
  return createClinicScene(canvas, onReady);
};

/** The small 3D hospital that builds itself on scroll. */
export default function ClinicModel({ className }: { className?: string }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const { state } = useLiveScene(canvas, createScene);

  return (
    <div aria-hidden="true" className={cn("pointer-events-none relative", className)}>
      {state === "still" && (
        <Image src={ASSETS.images.clinic} alt="" fill sizes="(min-width: 1024px) 50vw, 100vw" className="object-contain" />
      )}
      <canvas ref={canvas} className="absolute inset-0 size-full" />
    </div>
  );
}
