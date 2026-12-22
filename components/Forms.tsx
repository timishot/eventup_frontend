"use client";
import Link from "next/link";
import { useActionState, useState, useTransition, type ReactNode } from "react";
import { follow, removeMe, saveEvent, saveMe, signIn, signUp, type Said } from "@/app/actions";
import { kindList, kinds, type Kind, type Look } from "@/lib/kinds";
import { photos, photosFor, type Photo } from "@/lib/photos";
import { Shot } from "./Shot";
import { LookPicker, useWho } from "./Who";

/** A small button for things that can't be undone, which asks first. */
export function Sure({ action, question, children }: { action: () => Promise<Said | void>; question: string; children: ReactNode }) {
  const [busy, start] = useTransition();
  return <button className="link" disabled={busy} onClick={() => confirm(question) && start(async () => { const said = await action(); if (said?.error) alert(said.error); })}>{children}</button>;
}

export function SignForms({ next, guest }: { next: string; guest?: string }) {
  const [making, setMaking] = useState(Boolean(guest));
  const [inSaid, inAction, inBusy] = useActionState(signIn, {});
  const [upSaid, upAction, upBusy] = useActionState(signUp, {});
  // React empties a form after it is sent, so what was typed is kept here.
  const [email, setEmail] = useState("");
  const [name, setName] = useState(guest ?? "");
  const said = making ? upSaid : inSaid;
  return (
    <div className="sign">
      <h1>{making ? (guest ? `Make it yours, ${guest}` : "Make an account") : "Sign in"}</h1>
      {guest && making && <p>Add an email and password to put up events of your own, and to find your plans again on another phone or computer.</p>}
      <form action={making ? upAction : inAction} key={String(making)}>
        <input type="hidden" name="next" value={next} />
        {making && <label className="field"><span>Name</span><input name="name" value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" minLength={2} maxLength={30} required aria-describedby="n" /><small id="n">Shown on your events.</small></label>}
        <label className="field"><span>Email</span><input name="email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" maxLength={120} required />{making && <small>Only used to sign in. Nobody else can see it.</small>}</label>
        <label className="field"><span>Password</span><input name="password" type="password" autoComplete={making ? "new-password" : "current-password"} minLength={making ? 8 : 1} maxLength={200} required />{making && <small>At least 8 characters.</small>}</label>
        {said.error && <p className="error" role="alert">{said.error}</p>}
        <button className="button" disabled={inBusy || upBusy}>{making ? "Make my account" : "Sign in"}</button>
      </form>
      <p>{making ? "Already have an account?" : "New here?"} <button className="link" onClick={() => setMaking(!making)}>{making ? "Sign in" : "Make an account"}</button></p>
      {!making && !guest && <p className="note">You don&apos;t need an account to go to something. <Link href="/#dates">Find an event</Link> and say you&apos;re going.</p>}
    </div>
  );
}

export type Draft = { id?: string; title: string; about: string; place: string; kind: Kind; photo: Photo; day: string; from: string; until: string; price: string; room: string; link: string };

/** The photo and title beside the form are what people will see, and change as you type. */
export function EventForm({ draft, today }: { draft: Draft; today: string }) {
  const [d, setD] = useState(draft);
  const [said, action, busy] = useActionState(saveEvent, {});
  const set = (k: keyof Draft) => ({ name: k, value: d[k], onChange: (e: { target: { value: string } }) => setD({ ...d, [k]: e.target.value }) });
  return (
    <div className="split">
      <div className="split-photo is-draft" aria-hidden="true"><div key={d.photo}><Shot photo={d.photo} sizes="(max-width: 860px) 100vw, 46vw" first /></div><p>{d.title || "Your title"}</p></div>
      <div className="split-words">
        <h1>{d.id ? "Change your event" : "Add your event"}</h1>
        <form action={action} className="form">
          {d.id && <input type="hidden" name="id" value={d.id} />}
          <label className="field"><span>Title</span><input {...set("title")} minLength={3} maxLength={70} required autoComplete="off" /></label>
          <fieldset className="pick"><legend>Kind</legend>
            {kindList.map((k) => <label key={k} className="chip"><input type="radio" name="kind" value={k} checked={d.kind === k} onChange={() => setD({ ...d, kind: k, photo: photosFor(k)[0] })} /><span>{kinds[k].label}</span></label>)}
          </fieldset>
          <fieldset className="pick"><legend>Photo</legend>
            {photosFor(d.kind).map((p) => <label key={p} className="frame"><input type="radio" name="photo" value={p} checked={d.photo === p} onChange={() => setD({ ...d, photo: p })} /><Shot photo={p} sizes="180px" alt={photos[p].alt} /></label>)}
          </fieldset>
          <div className="three">
            <label className="field"><span>Day</span><input type="date" {...set("day")} min={d.id ? undefined : today} required /></label>
            <label className="field"><span>From</span><input type="time" {...set("from")} required /></label>
            <label className="field"><span>Until</span><input type="time" {...set("until")} required /></label>
          </div>
          <label className="field"><span>Where</span><input {...set("place")} maxLength={100} minLength={3} required autoComplete="off" /></label>
          <label className="field"><span>What will happen?</span><textarea {...set("about")} rows={6} minLength={20} maxLength={1500} required /></label>
          <div className="three">
            <label className="field"><span>Price in naira</span><input {...set("price")} inputMode="numeric" maxLength={12} /><small>Empty means free. People pay at the door.</small></label>
            <label className="field"><span>Places</span><input {...set("room")} inputMode="numeric" maxLength={8} /><small>Empty means no limit.</small></label>
            <label className="field"><span>Link</span><input {...set("link")} type="url" maxLength={300} placeholder="https://" /><small>If there is more to read.</small></label>
          </div>
          {said.error && <p className="error" role="alert">{said.error}</p>}
          <button className="button" disabled={busy}>{busy ? "One moment" : d.id ? "Save changes" : "Put it up"}</button>
        </form>
      </div>
    </div>
  );
}

export function MyHand({ name: first, look: start }: { name: string; look: Look }) {
  const [look, setLook] = useState(start);
  const [name, setName] = useState(first);
  const [said, setSaid] = useState("");
  const [bad, setBad] = useState(false);
  const [busy, go] = useTransition();
  return (
    <form className="form" onSubmit={(e) => { e.preventDefault(); go(async () => { const r = await saveMe({ name, ...look }); setBad(Boolean(r.error)); setSaid(r.error ?? "Saved."); }); }}>
      <LookPicker look={look} set={(l) => { setLook(l); setSaid(""); }} />
      <label className="field"><span>Your name</span><input value={name} onChange={(e) => { setName(e.target.value); setSaid(""); }} minLength={2} maxLength={30} required /></label>
      <div className="buttons"><button className="button" disabled={busy}>Save</button></div>
      <p role="status" className={bad ? "error" : "note"}>{said}</p>
    </form>
  );
}

export const RemoveMe = () => <Sure action={removeMe} question="Delete your account, the events you run, and all your plans, votes and questions? This can't be undone.">Delete everything about me</Sure>;

export function Follow({ person, on, name }: { person: string; on: boolean; name: string }) {
  const { ensure } = useWho();
  const [busy, start] = useTransition();
  return (
    <button className={`button ${on ? "is-quiet" : ""}`} disabled={busy} aria-pressed={on} onClick={async () => { if (await ensure()) start(async () => { await follow(person, !on); }); }}>
      {on ? `Following ${name}` : `Follow ${name}`}
    </button>
  );
}
