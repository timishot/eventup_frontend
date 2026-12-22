import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { cache, type CSSProperties } from "react";
import { removeEvent } from "@/app/actions";
import { Sure } from "@/components/Forms";
import { Raise } from "@/components/Raise";
import { Room } from "@/components/Room";
import { Shot } from "@/components/Shot";
import { me } from "@/lib/me";
import { photoOf, photos } from "@/lib/photos";
import { hourOf, sky } from "@/lib/sky";
import { getCrowd, getEvent, getRoom } from "@/lib/store";
import { hour, longDay, naira } from "@/lib/time";

const event = cache(getEvent);
type Props = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const e = await event((await params).id);
  return e ? { title: e.title, description: `${longDay(e.starts)}, ${hour(e.starts)} at ${e.place}. ${e.about.slice(0, 120)}`, openGraph: { images: [`/photos/${photoOf(e)}.webp`] } } : { title: "Event not found" };
}

export default async function Page({ params }: Props) {
  const { id } = await params;
  const who = await me();
  const [e, crowd, room] = await Promise.all([event(id), getCrowd(id), getRoom(id, who?.id)]);
  if (!e || !room) notFound();
  const host = who?.id === e.host;
  const photo = photoOf(e);
  return (
    <article className="split" style={sky(hourOf(e.starts)) as CSSProperties}>
      <div className="split-photo"><div><Shot photo={photo} sizes="(max-width: 860px) 100vw, 46vw" first alt={photos[photo].alt} /></div></div>
      <div className="split-words">
        <section className="event">
          {host && (
            <p className="event-host">
              You run this. <Link href={`/e/${id}/edit`}>Edit</Link> <Link href={`/e/${id}/screen`}>Big screen</Link>{" "}
              <Sure action={removeEvent.bind(null, id)} question="Remove this event, its polls and its questions? This can't be undone.">Remove</Sure>
            </p>
          )}
          <p>{longDay(e.starts)}, {hour(e.starts)} to {hour(e.ends)}</p>
          <h1>{e.title}</h1>
          <p>{e.place}<br />{e.price ? `${naira(e.price)}, paid at the door` : "Free"}</p>
          <Raise event={id} crowd={crowd} going={e.going} room={e.room} over={e.over} />
        </section>
        <section className="about">
          {e.about.split(/\n+/).map((p, i) => <p key={i}>{p}</p>)}
          {e.link && <p><a href={e.link} rel="nofollow noopener noreferrer" target="_blank">More at {new URL(e.link).hostname}</a></p>}
          <p>Run by <Link href={`/p/${e.host}`}>{e.hostName}</Link>.</p>
          {e.example && <p className="note">This is an example event, here so you can see how EventUp works. Join in as much as you like.</p>}
          {host && crowd.length > 0 && <details className="list"><summary>Everyone who is going ({e.going})</summary><ol>{crowd.map((p) => <li key={p.id}>{p.name}</li>)}</ol></details>}
        </section>
        <section aria-labelledby="room-title">
          <h2 id="room-title">In the room</h2>
          <p className="room-about">Vote and ask from your phone. It changes as people join in. <Link href={`/e/${id}/screen`}>See it on the big screen</Link></p>
          <Room event={id} first={room} host={host} over={e.over} />
        </section>
      </div>
    </article>
  );
}
