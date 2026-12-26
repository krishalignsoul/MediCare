import { Bell } from "lucide-react";
import { stagePreviews } from "@/content/LandingPanel/Home/organStage";
import { cn } from "@/lib/utils";

const { nearby, queue, times, reminder } = stagePreviews;

/** A small piece of the product beside each organ. */
export default function StagePreview({ organ }: { organ: "heart" | "lungs" | "eye" | "brain" }) {
  return (
    <div className="rounded-2xl bg-white/92 p-5 text-foreground shadow-[0_20px_50px_-18px_rgb(20_6_12/0.55)]">
      {organ === "heart" && (
        <>
          <p className="font-semibold">{nearby.title}</p>
          <ul className="mt-2 divide-y divide-line">
            {nearby.rows.map((row) => (
              <li key={row.name} className="py-2.5 last:pb-0">
                <span className="block font-medium leading-tight">{row.name}</span>
                <span className="text-[0.9375rem] text-body">{row.detail}</span>
              </li>
            ))}
          </ul>
        </>
      )}
      {organ === "lungs" && (
        <>
          <div className="flex items-end justify-between gap-4">
            <p className="text-body">
              {queue.now}
              <span className="mt-1 block text-4xl font-medium tabular-nums tracking-tight">{queue.nowNumber}</span>
            </p>
            <p className="text-right font-semibold text-ice-deep">
              {queue.you}
              <span className="block text-7xl font-medium leading-none tabular-nums tracking-tighter">{queue.yourNumber}</span>
            </p>
          </div>
          <p className="mt-4 border-t border-line pt-3 text-[0.9375rem] text-body">{queue.wait}</p>
        </>
      )}
      {organ === "eye" && (
        <>
          <p className="font-semibold">{times.title}</p>
          <ul className="mt-3 grid grid-cols-3 gap-2">
            {times.slots.map((slot) => (
              <li
                key={slot.time}
                className={cn(
                  "rounded-lg py-2 text-center tabular-nums",
                  slot.open ? "bg-[#0e4a56] font-semibold text-white" : "bg-line/60 text-body line-through",
                )}
              >
                {slot.time}
                {!slot.open && <span className="sr-only"> {times.taken}</span>}
              </li>
            ))}
          </ul>
        </>
      )}
      {organ === "brain" && (
        <div className="flex gap-4">
          <span className="grid size-11 shrink-0 place-items-center rounded-full bg-[#5f6d52] text-white">
            <Bell size={20} aria-hidden />
          </span>
          <div>
            <p className="text-[0.9375rem] text-body">{reminder.when}</p>
            <p className="mt-0.5 font-semibold leading-snug">{reminder.title}</p>
            <p className="mt-1.5 text-[0.9375rem] leading-snug text-body">{reminder.text}</p>
          </div>
        </div>
      )}
    </div>
  );
}
