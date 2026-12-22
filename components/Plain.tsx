import Link from "next/link";
import { photoOf } from "@/lib/photos";
import type { Up } from "@/lib/store";
import { hour, shortDay } from "@/lib/time";
import { Shot } from "./Shot";

/** Events as a short list, for pages where they are not the main thing. */
export function Plain({ events }: { events: Up[] }) {
  return (
    <ul className="plain">
      {events.map((e) => (
        <li key={e.id}>
          <Link href={`/e/${e.id}`} className={e.over ? "is-over" : ""}>
            <span className="thumb"><Shot photo={photoOf(e)} sizes="120px" /></span>
            <span><b>{e.title}</b>{shortDay(e.starts)}, {hour(e.starts)}<br />{e.place}</span>
            <span>{e.over ? "Over" : `${e.going} going`}</span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
