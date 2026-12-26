"use client";

import { useCallback, useEffect, useRef, type CSSProperties } from "react";
import Container from "@/components/Container/Container";
import { visitDay } from "@/content/LandingPanel/Home/visitDay";
import { useLiveScene } from "@/hooks/LandingPanel/useLiveScene";
import { useStageProgress } from "@/hooks/LandingPanel/useStageProgress";
import type { VisitScene } from "@/lib/visitScene";
import { cn } from "@/lib/utils";
import PulseLine from "./PulseLine";

const { moments } = visitDay;

const createScene = async (canvas: HTMLCanvasElement, onReady: () => void) => {
  const { createVisitScene } = await import("@/lib/visitScene");
  return createVisitScene(canvas, visitDay.labels, onReady);
};

export default function VisitDay() {
  const section = useRef<HTMLElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const progress = useRef(0);
  const { scene: sceneRef, state } = useLiveScene<VisitScene>(canvas, createScene);
  const onProgress = useCallback(
    (value: number) => {
      progress.current = value;
      sceneRef.current?.setProgress(value);
    },
    [sceneRef],
  );
  const { active, nearest } = useStageProgress(section, moments.length, onProgress);

  useEffect(() => {
    sceneRef.current?.setProgress(progress.current);
  }, [sceneRef, state]);

  if (state === "still") return <VisitList />;

  return (
    <section
      ref={section}
      id="visit"
      className="mc-stage mt-28 px-2 sm:mt-40 sm:px-3"
      style={{ "--scenes": moments.length, "--pace": "95svh" } as CSSProperties}
    >
      <div className="mc-stage-frame isolate overflow-hidden rounded-3xl">
        {moments.map((moment, i) => (
          <div
            key={moment.time}
            aria-hidden="true"
            data-active={i === nearest}
            className="mc-sky absolute inset-0"
            style={{ background: `linear-gradient(${moment.sky.join(", ")})` }}
          />
        ))}
        <canvas ref={canvas} aria-hidden="true" className="absolute inset-0 size-full" />
        <div
          className={cn(
            "relative flex h-full flex-col justify-between p-5 transition-colors duration-700 sm:p-10 lg:p-14",
            moments[nearest].dark ? "text-white" : "text-foreground",
          )}
        >
          <h2 className="text-3xl font-medium tracking-[-0.035em] sm:text-5xl">{visitDay.title}</h2>
          <ol className="grid">
            {moments.map((moment, i) => (
              <li key={moment.time} data-active={i === active} className="mc-moment col-start-1 row-start-1 self-end">
                <p className="text-lead font-medium">{moment.day}</p>
                <p className="text-[clamp(3.75rem,2rem+7vw,8.5rem)] font-medium leading-[0.95] tabular-nums tracking-[-0.06em]">
                  {moment.time}
                </p>
                <h3 className="mt-4 text-2xl font-semibold tracking-[-0.025em] sm:text-3xl">{moment.title}</h3>
                <p className="mt-2 max-w-[34ch] text-lead">{moment.text}</p>
              </li>
            ))}
          </ol>
        </div>
      </div>
    </section>
  );
}

/** The same visit as a plain list, for visitors who prefer less motion or can't run 3D. */
function VisitList() {
  return (
    <section id="visit" className="-scroll-mt-12 pt-32 sm:pt-44">
      <Container>
        <h2 className="text-display font-medium">{visitDay.title}</h2>
        <p className="mt-5 text-lead text-body">{visitDay.text}</p>
        <div className="mt-14 hidden lg:block">
          <PulseLine beats={moments.length} />
        </div>
        <ol className="mt-10 grid gap-x-8 border-l-2 border-garnet pl-6 lg:mt-6 lg:grid-cols-5 lg:border-0 lg:pl-0">
          {moments.map((moment) => (
            <li key={moment.time} className="pb-10 last:pb-0 lg:pb-0">
              <p className="text-4xl font-medium tabular-nums tracking-[-0.045em] text-garnet">{moment.time}</p>
              <p className="text-body">{moment.day}</p>
              <h3 className="mt-4 text-xl font-semibold tracking-[-0.02em]">{moment.title}</h3>
              <p className="mt-2 max-w-[34ch] text-body">{moment.text}</p>
            </li>
          ))}
        </ol>
      </Container>
    </section>
  );
}
