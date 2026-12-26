"use client";

import { useState } from "react";
import { CircleCheck } from "lucide-react";
import Button from "@/components/Button/Button";
import Container from "@/components/Container/Container";
import OrganView from "@/components/OrganView/OrganView";
import { organTheme } from "@/config/landingpanel/theme.config";
import { bookVisit, specialities, type SampleDoctor } from "@/content/LandingPanel/Home/bookVisit";
import { cn } from "@/lib/utils";

const { ticket } = bookVisit;
type Day = (typeof bookVisit.days)[number]["id"];

interface Choice {
  doctor: SampleDoctor;
  day: string;
  time: string;
}

export default function BookVisit() {
  const [speciality, setSpeciality] = useState(specialities[0]);
  const [day, setDay] = useState<Day>("tomorrow");
  const [choice, setChoice] = useState<Choice | null>(null);
  const [done, setDone] = useState(false);

  const clear = () => {
    setChoice(null);
    setDone(false);
  };
  const dayLabel = bookVisit.days.find((item) => item.id === day)!.label;

  return (
    <section id="book" className="-scroll-mt-12 pt-28 sm:pt-36">
      <Container>
        <div className="flex flex-wrap items-end justify-between gap-x-12 gap-y-5">
          <h2 className="max-w-[13ch] text-display font-medium text-balance">{bookVisit.title}</h2>
          <p className="max-w-[40ch] text-lead text-body">{bookVisit.text}</p>
        </div>

        <fieldset className="mt-12 grid grid-cols-3 gap-px overflow-clip rounded-3xl md:flex">
          <legend className="sr-only">{bookVisit.pickerLabel}</legend>
          {specialities.map((item) => (
            <label
              key={item.id}
              className={cn(
                "mc-organ-tile relative flex h-44 min-w-0 cursor-pointer flex-col justify-end md:h-80",
                item.id === "heart" || item.id === "eye" || item.id === "tooth" ? "text-white" : "text-foreground",
              )}
              style={{
                background: `radial-gradient(circle at 50% 40%, ${organTheme[item.id].glow}, ${organTheme[item.id].backdrop} 95%)`,
              }}
            >
              <input
                type="radio"
                name="speciality"
                value={item.id}
                checked={item.id === speciality.id}
                onChange={() => {
                  setSpeciality(item);
                  clear();
                }}
                className="sr-only"
              />
              <OrganView
                organ={item.id}
                active={item.id === speciality.id}
                sizes="(min-width: 768px) 24rem, 34vw"
                className="absolute inset-x-0 top-2 h-[62%] md:top-5 md:h-[76%]"
              />
              <span
                className={cn(
                  "relative m-2 self-start rounded-full px-3 py-1.5 text-[0.9375rem] font-semibold leading-tight md:m-4 md:px-4 md:py-2 md:text-base",
                  item.id === speciality.id && "bg-white text-foreground",
                )}
              >
                {item.name}
              </span>
            </label>
          ))}
        </fieldset>

        <div className="mt-10 grid gap-10 lg:grid-cols-[minmax(0,1fr)_25rem] lg:gap-16">
          <div>
            <div className="flex flex-wrap items-center justify-between gap-4">
              <h3 className="text-3xl font-medium tracking-[-0.03em]">{speciality.doctor}</h3>
              <div role="group" aria-label={bookVisit.dayLabel} className="flex rounded-full bg-ice p-1">
                {bookVisit.days.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    aria-pressed={item.id === day}
                    onClick={() => {
                      setDay(item.id);
                      clear();
                    }}
                    className={cn(
                      "min-h-11 cursor-pointer rounded-full px-5 font-semibold transition-colors",
                      item.id === day ? "bg-white text-foreground" : "text-ice-deep hover:text-foreground",
                    )}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            </div>

            <ul className="mt-6 divide-y divide-line border-y border-line">
              {speciality.doctors.map((doctor) => (
                <li key={doctor.name} className="grid gap-5 py-7 sm:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)] sm:gap-8">
                  <div>
                    <p className="text-xl font-semibold tracking-[-0.02em]">{doctor.name}</p>
                    <p className="mt-1 text-body">
                      {doctor.degree}, {doctor.years} {bookVisit.years}
                    </p>
                    <p className="mt-3">
                      {doctor.hospital}, {doctor.area}
                    </p>
                    <p className="font-semibold">
                      {bookVisit.fee} ₹{doctor.fee}
                    </p>
                  </div>
                  {doctor[day].length > 0 ? (
                    <div className="flex flex-wrap content-start gap-2">
                      {doctor[day].map((time) => {
                        const picked = choice?.doctor === doctor && choice.time === time;
                        return (
                          <button
                            key={time}
                            type="button"
                            aria-pressed={picked}
                            aria-label={`${doctor.name}, ${dayLabel}, ${time}`}
                            onClick={() => {
                              setChoice({ doctor, day: dayLabel, time });
                              setDone(false);
                            }}
                            className={cn(
                              "min-h-12 cursor-pointer rounded-xl border px-4 font-semibold tabular-nums transition-colors",
                              picked ? "border-garnet bg-garnet text-white" : "border-line hover:border-garnet hover:text-garnet",
                            )}
                          >
                            {time}
                          </button>
                        );
                      })}
                    </div>
                  ) : (
                    <p className="text-body">{bookVisit.full}</p>
                  )}
                </li>
              ))}
            </ul>
          </div>

          <div aria-live="polite" className="self-start lg:sticky lg:top-24">
            <div
              key={`${speciality.id} ${choice?.doctor.name} ${choice?.time} ${done}`}
              className={cn("mc-ticket overflow-clip rounded-3xl bg-garnet p-7 text-white", choice && "mc-ticket-turn")}
            >
            <p className="text-2xl font-medium tracking-[-0.03em]">{done ? ticket.done : ticket.title}</p>
            {!choice && <p className="mt-3 max-w-[30ch] pb-4 text-lead text-white/85">{ticket.empty}</p>}
            {choice && !done && (
              <>
                <p className="mt-5 text-6xl font-medium tabular-nums tracking-[-0.05em]">{choice.time}</p>
                <p className="mt-1 text-lead text-white/85">{choice.day}</p>
                <dl className="mt-6 grid grid-cols-[6rem_minmax(0,1fr)] gap-y-3">
                  <dt className="text-white/80">{ticket.doctor}</dt>
                  <dd className="font-semibold">{choice.doctor.name}</dd>
                  <dt className="text-white/80">{ticket.place}</dt>
                  <dd className="font-semibold">
                    {choice.doctor.hospital}, {choice.doctor.area}
                  </dd>
                </dl>
                <div className="mc-ticket-tear mt-7 pt-6">
                  <div className="flex items-baseline justify-between gap-4">
                    <span>{ticket.pay}</span>
                    <span className="text-2xl font-semibold tabular-nums">₹{choice.doctor.fee}</span>
                  </div>
                  <Button variant="light" className="mt-5 w-full" onClick={() => setDone(true)}>
                    {ticket.confirm}
                  </Button>
                </div>
              </>
            )}
            {choice && done && (
              <>
                <CircleCheck size={64} strokeWidth={1.4} aria-hidden className="mt-6 text-gold" />
                <p className="mt-5 text-lead text-white/90">{ticket.doneText}</p>
                <Button variant="light" className="mt-7 w-full" onClick={clear}>
                  {ticket.again}
                </Button>
              </>
            )}
            <p className="mt-6 text-[0.9375rem] font-medium text-gold">{ticket.emergency}</p>
            </div>
          </div>
        </div>
      </Container>
    </section>
  );
}
