import type { Metadata } from "next";
import { headers } from "next/headers";
import Link from "next/link";
import { notFound } from "next/navigation";
import type { CSSProperties } from "react";
import { renderSVG } from "uqr";
import { Screen } from "@/components/Screen";
import { Shot } from "@/components/Shot";
import { photoOf } from "@/lib/photos";
import { hourOf, sky } from "@/lib/sky";
import { getEvent, getRoom } from "@/lib/store";

export const metadata: Metadata = { title: "Big screen", robots: { index: false } };

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [e, room, h] = await Promise.all([getEvent(id), getRoom(id), headers()]);
  if (!e || !room) notFound();
  // On Vercel the site's own address is known. Anywhere else, use the one the page was opened with.
  const site = process.env.VERCEL_ENV === "production" ? process.env.VERCEL_PROJECT_PRODUCTION_URL! : (h.get("host") ?? "localhost:3004");
  const address = `${site}/e/${id}`;
  const code = renderSVG(`${site.startsWith("localhost") ? "http" : "https"}://${address}`, { border: 2, whiteColor: "#fff", blackColor: "#0a0e22" });
  return (
    <div className="screen" style={sky(hourOf(e.starts)) as CSSProperties}>
      <div className="screen-photo" aria-hidden="true"><Shot photo={photoOf(e)} sizes="100vw" first /></div>
      <Screen event={id} title={e.title} first={room} address={address} code={<span className="qr" role="img" aria-label={`QR code for ${address}`} dangerouslySetInnerHTML={{ __html: code }} />} />
      <Link className="screen-back" href={`/e/${id}`}>Back to the event</Link>
    </div>
  );
}
