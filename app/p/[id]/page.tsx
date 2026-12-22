import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { cache } from "react";
import { Follow } from "@/components/Forms";
import { Plain } from "@/components/Plain";
import { me } from "@/lib/me";
import { getHost } from "@/lib/store";

const host = cache(async (id: string) => getHost(id, (await me())?.id));
type Props = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const p = await host((await params).id);
  return { title: p ? p.name : "Page not found" };
}

export default async function Page({ params }: Props) {
  const p = await host((await params).id);
  if (!p) notFound();
  const next = p.events.filter((e) => !e.over), past = p.events.filter((e) => e.over).reverse();
  return (
    <div className="host">
      <div className="host-top">
        <div><h1>{p.name}</h1><p>{p.followers === 0 ? "No followers yet" : p.followers === 1 ? "1 follower" : `${p.followers} followers`}</p>
          {(await me())?.id !== p.id && <Follow person={p.id} on={p.following} name={p.name} />}</div>
      </div>
      <section><h2>Coming up</h2>{next.length ? <Plain events={next} /> : <p className="empty">Nothing planned at the moment.</p>}</section>
      {past.length > 0 && <section><h2>Been and gone</h2><Plain events={past} /></section>}
    </div>
  );
}
