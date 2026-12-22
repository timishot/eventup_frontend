"use client";
import { useEffect, type CSSProperties, type ReactNode } from "react";
import type { Room } from "@/lib/store";
import { Crowd } from "./Crowd";
import { useRoom } from "./Room";

/** For a projector: the newest open poll, with a crowd for each answer, and how to join in. */
export function Screen({ event, title, first, address, code }: { event: string; title: string; first: Room; address: string; code: ReactNode }) {
  const { room } = useRoom(event, first, 1500);
  const poll = room.polls.find((p) => p.open) ?? room.polls[0];
  const next = room.questions.find((q) => !q.done);
  const top = Math.max(...(poll?.choices.map((c) => c.n) ?? []), 1);

  // Keeps the projector from going to sleep, where the browser allows it.
  useEffect(() => {
    let lock: WakeLockSentinel | undefined;
    const hold = async () => { try { if (!document.hidden) lock = await navigator.wakeLock?.request("screen"); } catch { /* Not allowed here, which is fine. */ } };
    hold();
    document.addEventListener("visibilitychange", hold);
    return () => { document.removeEventListener("visibilitychange", hold); lock?.release(); };
  }, []);

  return (
    <div className="screen-in">
      <div className="screen-top">
        <h1>{poll ? poll.text : title}</h1>
        <div className="screen-join">{code}<p>Join in at <b>{address}</b></p></div>
      </div>
      {poll ? (
        <ul className="screen-poll">
          {poll.choices.map((c) => (
            <li key={c.id} style={{ "--share": c.n / top } as CSSProperties}>
              <Crowd hands={c.hands.map((h, i) => ({ skin: h.skin, sleeve: h.sleeve, pose: h.pose, key: String(i) }))} />
              <p><b>{c.n}</b>{c.text}</p>
            </li>
          ))}
        </ul>
      ) : <p className="screen-wait">The first poll shows up here when it opens.</p>}
      {next && <p className="screen-ask"><b>Most asked</b>{next.text}</p>}
    </div>
  );
}
