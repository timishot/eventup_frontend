"use client";
import { useCallback, useEffect, useRef, useState, type CSSProperties, type FormEvent } from "react";
import { addPoll, answer, ask, removeQuestion, second, setPoll, vote, type Said } from "@/app/actions";
import type { Room as RoomData } from "@/lib/store";
import { Hand } from "./Hand";
import { useWho } from "./Who";

/** Keeps a room up to date by asking every few seconds, and stops asking while the page is hidden. */
export function useRoom(event: string, first: RoomData, every = 2500) {
  const [room, setRoom] = useState(first);
  const [lost, setLost] = useState(false);
  const seen = useRef(first.v);
  const refresh = useCallback(async (force = false) => {
    try {
      const res = await fetch(`/api/room/${event}?v=${force ? 0 : seen.current}`, { cache: "no-store" });
      if (res.status === 200) { const next = (await res.json()) as RoomData; seen.current = next.v; setRoom(next); }
      setLost(!res.ok);
    } catch { setLost(true); }
  }, [event]);
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>, on = true;
    const loop = async () => { if (!document.hidden) await refresh(); if (on) timer = setTimeout(loop, every); };
    timer = setTimeout(loop, every);
    const back = () => { if (!document.hidden) refresh(); };
    document.addEventListener("visibilitychange", back);
    return () => { on = false; clearTimeout(timer); document.removeEventListener("visibilitychange", back); };
  }, [refresh, every]);
  return { room, setRoom, refresh, lost };
}

export function Room({ event, first, host, over }: { event: string; first: RoomData; host: boolean; over: boolean }) {
  const { room, setRoom, refresh, lost } = useRoom(event, first);
  const { who, ensure } = useWho();
  const [error, setError] = useState("");
  const [answering, setAnswering] = useState("");
  const askForm = useRef<HTMLFormElement>(null);

  const act = async (what: () => Promise<Said>, person = true) => {
    setError("");
    if (person && !(await ensure())) return false;
    try {
      const said = await what();
      if (said.error) setError(said.error);
      return !said.error;
    } catch {
      setError("That didn't go through. Check your connection and try again.");
      return false;
    } finally {
      refresh(true);
    }
  };

  const choose = (poll: RoomData["polls"][number], choice: string) => {
    if (poll.mine === choice) return;
    // Your hand moves at once. The server's answer replaces this a moment later.
    if (who) setRoom((r) => ({
      ...r,
      polls: r.polls.map((p) => p.id !== poll.id ? p : {
        ...p, mine: choice, total: p.total + (p.mine ? 0 : 1),
        choices: p.choices.map((c) => c.id === choice ? { ...c, n: c.n + 1, hands: [{ ...who, me: true }, ...c.hands] } : c.id === p.mine ? { ...c, n: c.n - 1, hands: c.hands.filter((h) => !h.me) } : c),
      }),
    }));
    act(() => vote(poll.id, choice));
  };

  const send = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = e.currentTarget;
    if (await act(() => ask(event, String(new FormData(form).get("question") ?? "")))) form.reset();
  };

  return (
    <div className="room">
      <div className="room-say" aria-live="polite">
        {error && <p className="error" role="alert">{error}</p>}
        {lost && <p className="note">You&apos;re offline, so this may be out of date. It will catch up by itself.</p>}
      </div>
      <div className="polls">
        {host && <NewPoll add={(q, o) => act(() => addPoll(event, q, o), false)} />}
        {room.polls.map((p) => {
          const top = Math.max(...p.choices.map((c) => c.n), 1);
          const closed = !p.open || over;
          return (
            <section key={p.id} className="poll" aria-labelledby={`p-${p.id}`}>
              <h3 id={`p-${p.id}`}>{p.text}</h3>
              <ul>
                {p.choices.map((c) => (
                  <li key={c.id}>
                    <button className={`choice ${c.n === top && closed ? "is-top" : ""}`} aria-pressed={p.mine === c.id} disabled={closed} onClick={() => choose(p, c.id)}>
                      <span className="choice-label">{c.text}</span>
                      <span className="choice-n">{c.n}<span className="sr"> {c.n === 1 ? "hand" : "hands"}{p.mine === c.id ? ", including yours" : ""}</span></span>
                      <Row hands={c.hands} />
                    </button>
                  </li>
                ))}
              </ul>
              <p className="note">
                {closed ? "Closed. " : p.mine ? "You can move your hand until it closes. " : ""}{p.total} {p.total === 1 ? "hand" : "hands"} in all.
                {host && <> <button className="link" onClick={() => act(() => setPoll(p.id, p.open ? "closed" : "open"), false)}>{p.open ? "Close poll" : "Open poll again"}</button>{" "}
                  <button className="link" onClick={() => confirm("Remove this poll and its votes?") && act(() => setPoll(p.id, "removed"), false)}>Remove poll</button></>}
              </p>
            </section>
          );
        })}
        {!room.polls.length && !host && <p className="empty">No polls yet. They show up here as soon as one opens.</p>}
      </div>

      <section className="asks" aria-labelledby="asks-title">
        <h3 id="asks-title">Questions</h3>
        {!over && (
          <form ref={askForm} onSubmit={send} className="ask">
            <label className="field"><span>Ask the people running it</span><textarea name="question" rows={2} maxLength={200} minLength={5} required /></label>
            <button className="button">Ask</button>
          </form>
        )}
        <ul>
          {room.questions.map((q) => (
            <li key={q.id} className={q.done ? "is-done" : ""}>
              <button className="second" aria-pressed={q.mine} disabled={q.own || over} onClick={() => act(() => second(q.id, !q.mine))}
                aria-label={q.own ? `${q.seconds} others want to know too` : `I want to know too. ${q.seconds} so far`}>
                <Hand look={{ skin: who?.skin ?? 1, sleeve: who?.sleeve ?? 2, pose: 1 }} /><b>{q.seconds + 1}</b>
              </button>
              <div>
                <p className="ask-text">{q.text}</p>
                <p className="note">{q.own ? "You asked this" : q.by}{q.done && !q.answer ? ". Answered out loud" : ""}
                  {(q.own || host) && <> <button className="link" onClick={() => confirm("Remove this question?") && act(() => removeQuestion(q.id), false)}>Remove</button></>}
                  {host && answering !== q.id && <> <button className="link" onClick={() => setAnswering(q.id)}>{q.done ? "Change the answer" : "Answer"}</button></>}
                </p>
                {q.answer && answering !== q.id && <p className="ask-answer">{q.answer}</p>}
                {host && answering === q.id && (
                  <form className="ask" onSubmit={async (e) => { e.preventDefault(); const words = String(new FormData(e.currentTarget).get("answer") ?? ""); if (await act(() => answer(q.id, words), false)) setAnswering(""); }}>
                    <label className="field"><span>Your answer. Leave it empty if you answered out loud.</span><textarea name="answer" rows={2} maxLength={400} defaultValue={q.answer ?? ""} autoFocus /></label>
                    <div className="buttons"><button className="button">Save answer</button><button type="button" className="button is-quiet" onClick={() => setAnswering("")}>Cancel</button></div>
                  </form>
                )}
              </div>
            </li>
          ))}
        </ul>
        {!room.questions.length && <p className="empty">{over ? "Nobody asked anything." : "No questions yet. Yours can be the first."}</p>}
      </section>
    </div>
  );
}

/** One hand for each vote, standing along the bottom of the answer. */
export function Row({ hands }: { hands: RoomData["polls"][number]["choices"][number]["hands"] }) {
  return (
    <span className="row" aria-hidden="true" style={{ "--n": Math.max(hands.length, 12) } as CSSProperties}>
      {hands.map((h, i) => <span key={h.me ? "me" : `${i - (hands[0]?.me ? 1 : 0)}`} className={h.me ? "is-me" : ""} style={{ "--i": i } as CSSProperties}><Hand look={h} /></span>)}
    </span>
  );
}

function NewPoll({ add }: { add: (q: string, options: string[]) => Promise<boolean> }) {
  const [open, setOpen] = useState(false);
  const [n, setN] = useState(3);
  const [busy, setBusy] = useState(false);
  if (!open) return <button className="button new-poll" onClick={() => setOpen(true)}>Add a poll</button>;
  return (
    <form className="form" onSubmit={async (e) => {
      e.preventDefault();
      const form = new FormData(e.currentTarget);
      setBusy(true);
      if (await add(String(form.get("q") ?? ""), form.getAll("o").map(String))) { setOpen(false); setN(3); }
      setBusy(false);
    }}>
      <label className="field"><span>Question</span><input name="q" maxLength={120} required autoFocus /></label>
      {Array.from({ length: n }, (_, i) => <label key={i} className="field"><span>Answer {i + 1}</span><input name="o" maxLength={40} required={i < 2} /></label>)}
      {n < 5 && <button type="button" className="link" onClick={() => setN(n + 1)}>Add another answer</button>}
      <div className="buttons"><button className="button" disabled={busy}>Open the poll</button><button type="button" className="button is-quiet" onClick={() => setOpen(false)}>Cancel</button></div>
    </form>
  );
}
