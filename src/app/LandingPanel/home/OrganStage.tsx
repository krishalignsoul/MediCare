"use client";

import { useCallback, useEffect, useRef, useState, type CSSProperties } from "react";
import Image from "next/image";
import Button from "@/components/Button/Button";
import { organTheme } from "@/config/landingpanel/theme.config";
import { ASSETS } from "@/constants/assets";
import { organStage } from "@/content/LandingPanel/Home/organStage";
import { useStageProgress } from "@/hooks/LandingPanel/useStageProgress";
import type { OrganScene } from "@/lib/organScene";
import { cn } from "@/lib/utils";
import StagePreview from "./StagePreview";

const { scenes } = organStage;

/** Same wait as .mc-stage-still in globals.css. */
const STILL_DELAY = 1200;

export default function OrganStage() {
  const section = useRef<HTMLElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const scene = useRef<OrganScene | null>(null);
  const progress = useRef(0);
  const [state, setState] = useState<"loading" | "ready" | "failed">("loading");

  const onProgress = useCallback((value: number) => {
    progress.current = value;
    scene.current?.setProgress(value);
  }, []);
  const { active, nearest: world } = useStageProgress(section, scenes.length, onProgress);

  useEffect(() => {
    const element = section.current;
    const surface = canvas.current;
    if (!element || !surface) return;
    let cancelled = false;
    const began = performance.now();

    const start = async () => {
      try {
        const { createOrganScene } = await import("@/lib/organScene");
        if (cancelled) return;
        scene.current = createOrganScene({
          canvas: surface,
          organs: scenes.map(({ organ, side }) => ({ name: organ, side, url: ASSETS.models[organ] })),
          calm: window.matchMedia("(prefers-reduced-motion: reduce)").matches,
          onReady: () => {
            setState("ready");
            /* The still picture is already up, so go on from it. */
            return performance.now() - began > STILL_DELAY;
          },
          onError: () => setState("failed"),
        });
        scene.current.setProgress(progress.current);
      } catch {
        if (!cancelled) setState("failed");
      }
    };
    void start();

    const watcher = new IntersectionObserver(([entry]) => scene.current?.setRunning(entry.isIntersecting));
    watcher.observe(element);
    const onPointer = (event: PointerEvent) => {
      if (event.pointerType !== "mouse") return;
      scene.current?.setPointer((event.clientX / window.innerWidth) * 2 - 1, (event.clientY / window.innerHeight) * 2 - 1);
    };
    element.addEventListener("pointermove", onPointer);

    return () => {
      cancelled = true;
      watcher.disconnect();
      element.removeEventListener("pointermove", onPointer);
      scene.current?.dispose();
      scene.current = null;
    };
  }, []);

  return (
    <section
      ref={section}
      aria-label={organStage.label}
      className="mc-stage px-2 sm:px-3"
      style={{ "--scenes": scenes.length } as CSSProperties}
    >
      <div
        data-corner={active >= 0 ? scenes[active].side : undefined}
        className="mc-stage-frame isolate overflow-hidden rounded-3xl"
      >
        {scenes.map(({ organ }, i) => (
          <div
            key={organ}
            aria-hidden="true"
            data-active={i === world}
            className="mc-stage-world absolute inset-0"
            style={
              {
                "--glow": organTheme[organ].glow,
                "--backdrop": organTheme[organ].backdrop,
                "--glow-x": scenes[i].side === "left" ? "72%" : "28%",
              } as CSSProperties
            }
          />
        ))}

        <canvas
          ref={canvas}
          role="img"
          aria-label={scenes[world].alt}
          className={cn("absolute inset-0 size-full", state === "failed" && "hidden")}
        />
        <Image
          src={ASSETS.images[scenes[world].organ]}
          alt={state === "failed" ? scenes[world].alt : ""}
          width={1000}
          height={1000}
          fetchPriority="high"
          loading="eager"
          className={cn(
            "mc-stage-still absolute top-[2%] h-[56%] w-full object-contain p-4 md:top-0 md:h-full md:w-3/5 md:p-14",
            scenes[world].side === "left" ? "right-0" : "left-0",
            state === "ready" && "opacity-0",
          )}
        />

        {scenes.map((item, i) => {
          const Title = i === 0 ? "h1" : "h2";
          const first = item.side === "left";
          return (
            <div key={item.organ}>
              <div className="mc-steps" data-side={item.side} data-active={i === active}>
                <p className="mc-step flex h-14 items-center px-5 font-medium text-body sm:px-8" style={{ "--i": 0 } as CSSProperties}>
                  {item.speciality}
                </p>
                <div className="mc-step px-5 pb-4 pt-1 sm:px-8 md:pt-4" style={{ "--i": 1 } as CSSProperties}>
                  <Title className="text-stage font-medium text-balance">{item.title}</Title>
                </div>
                <div
                  className="mc-step flex flex-wrap items-center justify-between gap-x-8 gap-y-5 px-5 pb-5 pt-2 sm:px-8 md:pt-4 lg:flex-nowrap"
                  style={{ "--i": 2 } as CSSProperties}
                >
                  <p className="max-w-[36ch] text-lead text-body">{item.text}</p>
                  <Button href={item.cta.href}>{item.cta.label}</Button>
                </div>
              </div>
              <div
                data-active={i === active}
                className={cn("mc-preview absolute bottom-8 hidden w-72 md:block", first ? "right-8" : "left-8")}
              >
                <StagePreview organ={item.organ} />
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
