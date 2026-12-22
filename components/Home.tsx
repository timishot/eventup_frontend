"use client";
import Link from "next/link";
import { useDeferredValue, useEffect, useMemo, useRef, useState } from "react";
import { kindList, kinds, type Kind } from "@/lib/kinds";
import { photoOf } from "@/lib/photos";
import { hourOf, nightOrder, sky } from "@/lib/sky";
import type { Listed } from "@/lib/store";
import { hour, longDay, naira, shortDay } from "@/lib/time";
import { Shot } from "./Shot";

const START = 16.25; // The page opens a little after four, as the sun starts to go down.
const say = (h: number) => {
  const m = Math.round(h * 60) % 1440, at = Math.floor(m / 60);
  return `${at % 12 || 12}:${String(m % 60).padStart(2, "0")}${at < 12 ? "am" : "pm"}`;
};

/** One night, from sunset to sunrise. Scrolling moves the time, the light and the photos together. */
export function Home({ events }: { events: Listed[] }) {
  const night = useRef<HTMLDivElement>(null);
  // At most nine, the soonest ones, in the order of the hour they start. Every event is in the list below.
  const shown = useMemo(() => events.slice(0, 9).sort((a, b) => nightOrder(a.starts) - nightOrder(b.starts)), [events]);
  const hours = useMemo(() => {
    const list = shown.map((e) => 12 + nightOrder(e.starts));
    return [Math.min(START, (list[0] ?? START) - 0.75), ...list];
  }, [shown]);
  const first = Math.floor(hours[0]), last = Math.ceil(hours.at(-1)! + 0.5);
  const down = (h: number) => `${((h - first) / Math.max(last - first, 1)) * 100}%`;

  useEffect(() => {
    const el = night.current!;
    const shots = [...el.querySelectorAll<HTMLElement>(".shot")];
    const marks = [...el.querySelectorAll<HTMLElement>(".dial a")];
    const clock = el.querySelector<HTMLElement>(".clock")!;
    const still = matchMedia("(prefers-reduced-motion: reduce)");
    let frame = 0;
    const draw = () => {
      frame = 0;
      const p = Math.min(Math.max(-el.getBoundingClientRect().top / innerHeight, 0), shots.length - 1);
      const i = Math.min(Math.floor(p), shots.length - 2), t = p - i;
      const now = shots.length < 2 ? hours[0] : hours[i] + (hours[i + 1] - hours[i]) * t;
      shots.forEach((s, n) => {
        let r = Math.min(Math.max(p - n + 1, 0), 1);
        if (still.matches) r = r < 0.5 ? 0 : 1;
        const left = Math.min(Math.max(p - n, 0), 1);
        s.style.visibility = r > 0 && left < 1 ? "visible" : "hidden";
        s.style.setProperty("--r", r.toFixed(4));
        s.style.setProperty("--left", still.matches ? "0" : left.toFixed(4));
      });
      for (const [k, v] of Object.entries(sky(now))) document.documentElement.style.setProperty(k, v);
      clock.style.top = down(now);
      clock.textContent = say(now);
      marks.forEach((m, n) => { if (Math.round(p) === n) m.setAttribute("aria-current", "true"); else m.removeAttribute("aria-current"); });
    };
    const ask = () => { frame ||= requestAnimationFrame(draw); };
    draw();
    el.classList.add("is-on");
    addEventListener("scroll", ask, { passive: true });
    addEventListener("resize", ask);
    return () => {
      cancelAnimationFrame(frame);
      removeEventListener("scroll", ask);
      removeEventListener("resize", ask);
      for (const k of ["--high", "--low"]) document.documentElement.style.removeProperty(k);
    };
  }, [hours, shown, first, last]);

  // Words come up out of the dark as each hour arrives.
  useEffect(() => {
    const seen = new IntersectionObserver((all) => all.forEach((s) => s.target.classList.toggle("is-seen", s.isIntersecting)), { threshold: 0.35 });
    night.current!.querySelectorAll(".hour").forEach((h) => seen.observe(h));
    return () => seen.disconnect();
  }, [shown]);

  return (
    <>
      <div className="night" ref={night}>
        <div className="stage" aria-hidden="true">
          <div className="shot"><Shot photo="sunset" sizes="100vw" first /></div>
          {shown.map((e) => <div className="shot" key={e.id}><Shot photo={photoOf(e)} sizes="100vw" /></div>)}
          <div className="shade" />
        </div>
        <section className="hour is-first" id="sunset">
          <div>
            <h1>What&apos;s on, from sunset to sunrise</h1>
            <p>Scroll through the night, or <Link href="#dates">see everything by date</Link>.</p>
          </div>
        </section>
        {shown.map((e) => (
          <section className="hour" id={`at-${e.id}`} key={e.id}>
            <Link href={`/e/${e.id}`}>
              <h2>{e.title}</h2>
              <p>{longDay(e.starts)} at {hour(e.starts)}</p>
              <p>{e.place}</p>
              <span className="more">More about it</span>
            </Link>
          </section>
        ))}
        <nav className="dial" aria-label="Go to an hour">
          <div>
            {Array.from({ length: last - first + 1 }, (_, i) => first + i).map((h) => <i key={h} style={{ top: down(h) }} />)}
            {hours.map((h, i) => <Link key={i} replace href={i ? `#at-${shown[i - 1].id}` : "#sunset"} style={{ top: down(h) }}><span className="sr">{i ? `${hour(shown[i - 1].starts)}, ${shown[i - 1].title}` : "Sunset"}</span></Link>)}
            <span className="clock" aria-hidden="true">{say(hours[0])}</span>
          </div>
        </nav>
      </div>
      <Dates events={events} />
    </>
  );
}

function Dates({ events }: { events: Listed[] }) {
  const [kind, setKind] = useState<Kind | "">("");
  const [find, setFind] = useState("");
  const [over, setOver] = useState(events[0]?.id);
  const words = useDeferredValue(find).trim().toLowerCase();
  const list = events.filter((e) => (!kind || e.kind === kind) && (!words || `${e.title} ${e.place} ${e.hostName}`.toLowerCase().includes(words)));
  const lit = list.find((e) => e.id === over) ?? list[0];
  return (
    <section className="dates" id="dates" aria-labelledby="dates-title">
      <div className="dates-photo" aria-hidden="true">
        {events.slice(0, 40).filter((e, i, a) => a.findIndex((x) => photoOf(x) === photoOf(e)) === i).map((e) => (
          <div key={photoOf(e)} className={lit && photoOf(lit) === photoOf(e) ? "is-lit" : ""}><Shot photo={photoOf(e)} sizes="42vw" /></div>
        ))}
      </div>
      <div className="dates-list">
        <h2 id="dates-title">Everything, by date</h2>
        <div className="dates-find">
          <label className="field"><span>Name or place</span><input type="search" value={find} onChange={(e) => setFind(e.target.value)} /></label>
          <label className="field"><span>Kind</span>
            <select value={kind} onChange={(e) => setKind(e.target.value as Kind | "")}>
              <option value="">Every kind</option>
              {kindList.map((k) => <option key={k} value={k}>{kinds[k].label}</option>)}
            </select>
          </label>
        </div>
        <p className="sr" role="status">{list.length} {list.length === 1 ? "event" : "events"}</p>
        <ol>
          {list.map((e) => (
            <li key={e.id}>
              <Link href={`/e/${e.id}`} className={lit?.id === e.id ? "is-lit" : ""} onPointerEnter={() => setOver(e.id)} onFocus={() => setOver(e.id)}>
                <span className="thumb"><Shot photo={photoOf(e)} sizes="80px" /></span>
                <time><span>{shortDay(e.starts)}</span> <span>{hour(e.starts)}</span></time>
                <span><b>{e.title}</b>{e.place}</span>
                <span className="dates-end"><span>{naira(e.price)}</span> <span>{e.room && e.going >= e.room ? "Full" : `${e.going} going`}</span></span>
              </Link>
            </li>
          ))}
        </ol>
        {!list.length && <p>Nothing matches that. <button className="link" onClick={() => { setKind(""); setFind(""); }}>Show every event</button></p>}
        <div className="dates-run">
          <h2>Have a night of your own?</h2>
          <p>Add it in a few minutes. You get a page to share, a list of who is coming, and live polls and questions for the night itself.</p>
          <Link className="button" href="/new">Add your event</Link>
        </div>
      </div>
    </section>
  );
}
