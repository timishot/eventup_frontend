import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { signOut } from "@/app/actions";
import { MyHand, RemoveMe } from "@/components/Forms";
import { Plain } from "@/components/Plain";
import { me } from "@/lib/me";
import { mine } from "@/lib/store";

export const metadata: Metadata = { title: "You" };

export default async function Page() {
  const who = await me();
  if (!who) redirect("/sign-in");
  const { going, runs, follows, suggested } = await mine(who.id);
  const people = (list: typeof follows) => <ul className="people">{list.map((p) => <li key={p.id}><Link href={`/p/${p.id}`}>{p.name}</Link></li>)}</ul>;
  return (
    <div className="you">
      <h1>Hello, {who.name}</h1>
      {!who.member && <p className="you-guest">You&apos;re a guest, so only this browser knows your plans. <Link href="/sign-in">Add an email and password</Link> to keep them, and to put up events of your own.</p>}
      <div className="you-grid">
        <div>
          <section><h2>Where you&apos;re going</h2>{going.length ? <Plain events={going} /> : <p className="empty">Nothing yet. <Link href="/#dates">Find an event</Link></p>}</section>
          {who.member && <section><h2>You run</h2>{runs.length ? <Plain events={runs} /> : <p className="empty">Nothing yet.</p>}<p><Link className="button" href="/new">Add an event</Link></p></section>}
          {follows.length > 0 && <section><h2>You follow</h2>{people(follows)}</section>}
          {suggested.length > 0 && <section><h2>They run things you go to</h2>{people(suggested)}</section>}
        </div>
        <aside><h2>Your name and hand</h2><p className="note">Your hand stands for you when you vote in a poll.</p><MyHand name={who.name} look={{ skin: who.skin, sleeve: who.sleeve, pose: who.pose }} />
          <div className="you-end">
            {who.member && <form action={signOut}><button className="link">Sign out</button></form>}
            <RemoveMe />
          </div>
        </aside>
      </div>
    </div>
  );
}
