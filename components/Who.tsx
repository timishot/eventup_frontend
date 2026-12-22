"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { createContext, useCallback, useContext, useRef, useState, type FormEvent, type ReactNode } from "react";
import { join } from "@/app/actions";
import { poseNames, skinNames, skins, sleeveNames, sleeves, type Look } from "@/lib/kinds";
import { Hand } from "./Hand";

type Person = Look & { id: string; name: string; member: boolean };
const Context = createContext<{ who: Person | null; ensure: () => Promise<boolean> }>({ who: null, ensure: async () => false });
export const useWho = () => useContext(Context);

/** Choosing what your hand looks like, with the hand itself as the preview. */
export function LookPicker({ look, set }: { look: Look; set: (l: Look) => void }) {
  const row = (legend: string, key: keyof Look, names: string[], colours?: string[]) => (
    <fieldset className="look-row">
      <legend>{legend}</legend>
      {names.map((n, i) => (
        <label key={n} className={colours ? "dot" : "chip"} style={colours && { background: colours[i] }}>
          <input type="radio" name={key} value={i} checked={look[key] === i} onChange={() => set({ ...look, [key]: i })} />
          <span className={colours && "sr"}>{n}</span>
        </label>
      ))}
    </fieldset>
  );
  return (
    <div className="look">
      <div className="look-hand"><Hand look={look} /></div>
      <div>
        {row("Skin", "skin", skinNames, skins)}
        {row("Sleeve", "sleeve", sleeveNames, sleeves)}
        {row("Hand", "pose", poseNames)}
      </div>
    </div>
  );
}

export function WhoProvider({ who, children }: { who: Person | null; children: ReactNode }) {
  const router = useRouter();
  const path = usePathname();
  const dialog = useRef<HTMLDialogElement>(null);
  const answer = useRef<(ok: boolean) => void>(undefined);
  const joined = useRef(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  /** Asks for a name the first time someone wants to join in. Resolves to false if they change their mind. */
  const ensure = useCallback(() => {
    if (who || joined.current) return Promise.resolve(true);
    dialog.current?.showModal();
    return new Promise<boolean>((done) => { answer.current = done; });
  }, [who]);

  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      const said = await join({ name: String(new FormData(e.currentTarget).get("name") ?? "") });
      if (said.error) return setError(said.error);
      joined.current = true;
      answer.current?.(true);
      answer.current = undefined;
      dialog.current?.close();
      router.refresh();
    } catch {
      setError("That didn't go through. Check your connection and try again.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <Context.Provider value={{ who, ensure }}>
      {children}
      <dialog ref={dialog} className="dialog" aria-labelledby="name-title" onClose={() => { answer.current?.(false); answer.current = undefined; }}
        onClick={(e) => e.target === e.currentTarget && dialog.current?.close()}>
        <form onSubmit={submit}>
          <h2 id="name-title">What should we call you?</h2>
          <label className="field">
            <span>Your name</span>
            <input name="name" autoComplete="given-name" maxLength={30} required minLength={2} aria-describedby="name-note" />
          </label>
          <p id="name-note" className="note">Other people at the event can see it. There&apos;s nothing else to fill in.</p>
          {error && <p className="error" role="alert">{error}</p>}
          <div className="buttons">
            <button className="button" disabled={busy}>{busy ? "One moment" : "Continue"}</button>
            <button type="button" className="button is-quiet" onClick={() => dialog.current?.close()}>Not now</button>
          </div>
          <p className="note">Have an account? <Link href={`/sign-in?next=${path}`} onClick={() => dialog.current?.close()}>Sign in</Link></p>
        </form>
      </dialog>
    </Context.Provider>
  );
}
