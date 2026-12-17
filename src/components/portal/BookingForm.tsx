"use client";

import { useState } from "react";
import { trackAction } from "./Tracker";

// "Book a viewing": composes a message to Realogic's sales team, by WhatsApp
// (the default) or email, in the visitor's own app. Nothing is sent to or
// stored by this website, so no personal data passes through it.

const TIMES = ["Morning", "Afternoon", "Any time"] as const;

const input =
  "min-h-12 w-full rounded-[2px] border border-night-control bg-night px-3 text-[15px] text-white placeholder:text-night-muted focus:border-sky focus:outline-2 focus:outline-sky/30";
const labelText = "text-[11px] font-semibold tracking-[1.2px] text-night-muted uppercase";

function todayIso() {
  const d = new Date();
  return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
}

const readableDate = (iso: string) =>
  new Intl.DateTimeFormat("en-GB", { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" }).format(
    new Date(`${iso}T00:00:00Z`),
  );

export function BookingForm({
  siteName,
  whatsapp,
  email,
  propertyName,
  reference,
}: {
  siteName: string;
  whatsapp: string;
  email: string;
  propertyName: string;
  reference: string;
}) {
  const [channel, setChannel] = useState<"whatsapp" | "email">("whatsapp");

  function compose(form: HTMLFormElement): string {
    const data = new FormData(form);
    const name = String(data.get("name") ?? "").trim();
    const day = String(data.get("day") ?? "");
    const time = String(data.get("time") ?? "Any time");
    const note = String(data.get("note") ?? "").trim();
    const when = day ? `${readableDate(day)}, ${time.toLowerCase()}` : `any day, ${time.toLowerCase()}`;
    return [
      `Hello ${siteName}, I'd like to view ${propertyName} (ref ${reference}).`,
      `Preferred time: ${when}.`,
      note && note,
      name && `My name is ${name}.`,
    ]
      .filter(Boolean)
      .join("\n");
  }

  function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const text = compose(event.currentTarget);
    const href =
      channel === "whatsapp"
        ? `https://wa.me/${whatsapp}?text=${encodeURIComponent(text)}`
        : `mailto:${email}?subject=${encodeURIComponent(`Viewing: ${propertyName} (ref ${reference})`)}&body=${encodeURIComponent(text)}`;
    trackAction("viewing_request");
    window.location.href = href;
  }

  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-3.5">
      <label className="flex flex-col gap-1">
        <span className={labelText}>Your name</span>
        <input name="name" autoComplete="given-name" maxLength={60} className={input} placeholder="So we know who to expect" />
      </label>
      <div className="grid grid-cols-2 gap-2.5">
        <label className="flex flex-col gap-1">
          <span className={labelText}>Day</span>
          <input name="day" type="date" min={todayIso()} className={`${input} [color-scheme:dark]`} />
        </label>
        <label className="flex flex-col gap-1">
          <span className={labelText}>Time</span>
          <select name="time" defaultValue="Any time" className={input}>
            {TIMES.map((t) => (
              <option key={t}>{t}</option>
            ))}
          </select>
        </label>
      </div>
      <label className="flex flex-col gap-1">
        <span className={labelText}>Anything we should know</span>
        <textarea
          name="note"
          rows={2}
          maxLength={400}
          className={`${input} py-2.5`}
          placeholder="Optional: questions, who's coming"
        />
      </label>
      <fieldset className="flex flex-col gap-1.5">
        <legend className={`${labelText} pb-1`}>Send it by</legend>
        <div className="flex overflow-hidden rounded-[2px] border border-night-control">
          {(["whatsapp", "email"] as const).map((c) => (
            <label
              key={c}
              className={`flex min-h-11 flex-1 cursor-pointer items-center justify-center text-sm font-bold ${
                channel === c ? "bg-sky text-night" : "text-night-soft hover:text-white"
              }`}
            >
              <input
                type="radio"
                name="channel"
                value={c}
                checked={channel === c}
                onChange={() => setChannel(c)}
                className="sr-only"
              />
              {c === "whatsapp" ? "WhatsApp" : "Email"}
            </label>
          ))}
        </div>
      </fieldset>
      <button
        type="submit"
        className="min-h-12 rounded-[2px] border border-sky px-4 text-[15px] font-bold text-sky hover:bg-sky hover:text-night"
      >
        {channel === "whatsapp" ? "Open WhatsApp to send" : "Open email to send"}
      </button>
      <p className="text-xs leading-5 text-night-muted">
        This opens {channel === "whatsapp" ? "WhatsApp" : "your email app"} with the message written for you. This
        website doesn&apos;t keep what you type.
      </p>
    </form>
  );
}
