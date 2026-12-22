import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { SignForms } from "@/components/Forms";
import { Shot } from "@/components/Shot";
import { me } from "@/lib/me";

export const metadata: Metadata = { title: "Sign in" };

export default async function Page({ searchParams }: { searchParams: Promise<{ next?: string | string[] }> }) {
  const [who, { next }] = [await me(), await searchParams];
  if (who?.member) redirect("/you");
  return (
    <div className="split">
      <div className="split-photo is-short" aria-hidden="true"><div><Shot photo="stage" sizes="(max-width: 860px) 100vw, 46vw" first /></div></div>
      <div className="split-words"><SignForms next={typeof next === "string" ? next : "/you"} guest={who?.name} /></div>
    </div>
  );
}
