"use client";
import { useOptimistic, useState, useTransition } from "react";
import { raise } from "@/app/actions";
import type { Person } from "@/lib/store";
import { useWho } from "./Who";

const list = (names: string[], total: number) => {
  const first = names.slice(0, 3), rest = total - first.length;
  if (rest > 0) return `${first.join(", ")} and ${rest} ${rest === 1 ? "other" : "others"}`;
  return first.length > 1 ? `${first.slice(0, -1).join(", ")} and ${first.at(-1)}` : first[0];
};

/** Saying you're going, and who else is. */
export function Raise({ event, crowd, going, room, over }: { event: string; crowd: Person[]; going: number; room: number | null; over: boolean }) {
  const { who, ensure } = useWho();
  const [error, setError] = useState("");
  const [busy, start] = useTransition();
  const was = Boolean(who && crowd.some((p) => p.id === who.id));
  const [up, setUp] = useOptimistic(was);
  const others = crowd.filter((p) => p.id !== who?.id).map((p) => p.name);
  const total = going - (was ? 1 : 0) + (up ? 1 : 0);
  const full = Boolean(room && total >= room && !up);

  const toggle = async () => {
    setError("");
    const next = !up;
    if (next && !(await ensure())) return;
    start(async () => {
      if (who) setUp(next);
      try {
        const said = await raise(event, next);
        if (said.error) setError(said.error);
      } catch {
        setError("That didn't go through. Check your connection and try again.");
      }
    });
  };

  if (over) return <p className="going">This has been and gone. {total} {total === 1 ? "person" : "people"} went.</p>;
  return (
    <div className="going">
      <button className={`button ${up ? "is-on" : ""}`} onClick={toggle} disabled={busy || full} aria-pressed={up}>
        {full ? "Every place is taken" : up ? "You're going" : "I'm going"}
      </button>
      <p aria-live="polite">
        {up ? <>{total > 1 ? `With ${list(others, total - 1)}` : "You're the first"}. <button className="link" onClick={toggle} disabled={busy}>I can&apos;t make it</button>.</>
          : total ? `${list(others, total)} ${total === 1 ? "is" : "are"} going.` : "Nobody has said yes yet."}
        {room && !full ? ` ${room - total} of ${room} places left.` : ""}
      </p>
      {error && <p className="error" role="alert">{error}</p>}
    </div>
  );
}
