import Link from "next/link";
import { Shot } from "@/components/Shot";

export default function NotFound() {
  return (
    <div className="split">
      <div className="split-photo is-short" aria-hidden="true"><div><Shot photo="pots" sizes="(max-width: 860px) 100vw, 46vw" first /></div></div>
      <div className="split-words lost"><h1>Nothing here tonight</h1><p>This page doesn&apos;t exist, or the event has been taken down.</p><Link className="button" href="/#dates">See what&apos;s on</Link></div>
    </div>
  );
}
