import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { EventForm } from "@/components/Forms";
import { me } from "@/lib/me";
import { toField } from "@/lib/time";

export const metadata: Metadata = { title: "Add an event" };

export default async function Page() {
  if (!(await me())?.member) redirect("/sign-in?next=/new");
  const day = (n: number) => toField(Date.now() + n * 86_400_000).slice(0, 10);
  return <EventForm today={day(0)} draft={{ title: "", about: "", place: "", kind: "music", photo: "drums", day: day(7), from: "18:00", until: "20:00", price: "", room: "", link: "" }} />;
}
