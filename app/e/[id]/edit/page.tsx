import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { EventForm } from "@/components/Forms";
import { photoOf } from "@/lib/photos";
import { me } from "@/lib/me";
import { getEvent } from "@/lib/store";
import { toField } from "@/lib/time";

export const metadata: Metadata = { title: "Change your event" };

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const [e, who] = [await getEvent((await params).id), await me()];
  if (!e || !who || e.host !== who.id) notFound();
  const starts = toField(e.starts);
  return (
    <EventForm today={toField(Date.now()).slice(0, 10)} draft={{
      id: e.id, title: e.title, about: e.about, place: e.place, kind: e.kind, photo: photoOf(e), day: starts.slice(0, 10), from: starts.slice(11), until: toField(e.ends).slice(11),
      price: e.price ? String(e.price) : "", room: e.room ? String(e.room) : "", link: e.link ?? "",
    }} />
  );
}
