import type { CSSProperties } from "react";
import type { Look } from "@/lib/kinds";
import { Hand } from "./Hand";

export type InCrowd = Look & { key?: string; up?: boolean; me?: boolean; name?: string };

// Places hands so that however many are shown, they are spread evenly from side to side.
function spread(i: number) {
  let at = 0, half = 0.5;
  for (let n = i + 1; n; n >>= 1, half /= 2) if (n & 1) at += half;
  return at;
}
// The same "random" number every time, so the server and the browser agree.
const wobble = (i: number, k: number) => { const x = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return x - Math.floor(x); };

/** A crowd of hands along the bottom of whatever it is in. Only decoration: always say the number in words too. */
export function Crowd({ hands, className }: { hands: InCrowd[]; className?: string }) {
  let place = 0;
  return (
    <div className={`crowd ${className ?? ""}`} aria-hidden="true">
      {hands.map((h, i) => {
        const at = h.me ? 0.5 : spread(place++);
        const size = h.me ? 1.18 : 0.8 + wobble(i, 1) * 0.32;
        return (
          <span
            key={h.key ?? i}
            className={`${h.up === false ? "is-down" : ""} ${h.me ? "is-me" : ""}`}
            style={{ "--at": `${(at * 100).toFixed(2)}%`, "--size": size.toFixed(3), "--tilt": `${((wobble(i, 2) - 0.5) * 17).toFixed(1)}deg`, "--drop": `${(wobble(i, 3) * 26).toFixed(1)}%`, "--wait": `${Math.round(at * 420 + wobble(i, 4) * 160)}ms`, zIndex: Math.round(size * 100) } as CSSProperties}
          >
            <Hand look={h} style={i % 2 && !h.me ? { scale: "-1 1" } : undefined} />
            {h.name && <b>{h.name}</b>}
          </span>
        );
      })}
    </div>
  );
}
