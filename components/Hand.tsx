import type { CSSProperties } from "react";
import { poses, skins, sleeves, type Look } from "@/lib/kinds";

/** The three hands, drawn once per page and reused everywhere. Colours come from --skin and --sleeve. */
export function HandShapes() {
  const finger = { stroke: "var(--skin)", strokeWidth: 13.5, strokeLinecap: "round" as const, fill: "none" };
  const fold = { stroke: "#000", strokeOpacity: 0.22, strokeWidth: 2.6, strokeLinecap: "round" as const, fill: "none" };
  const arm = (
    <>
      <path d="M36 128 h32 l3 90 h-38 z" fill="var(--skin)" />
      <path d="M29 196 q21 -7 45 0 l9 164 h-63 z" fill="var(--sleeve)" stroke="#0e1f16" strokeOpacity="0.35" strokeWidth="2" />
      <path d="M28.500 208 q22 -7 46 0" {...fold} strokeOpacity={0.16} />
    </>
  );
  const palm = <path d="M28 92 q0 -14 14 -14 h20 q14 0 14 14 v26 q0 24 -24 24 t-24 -24 z" fill="var(--skin)" />;
  return (
    <svg width="0" height="0" style={{ position: "absolute" }} aria-hidden="true">
      <symbol id="hand-open" viewBox="0 0 104 340">
        {arm}
        <path d="M35 124 Q18 110 10 84" {...finger} strokeWidth={14.5} />
        <path d="M35 90 L28 36 M47 86 L46 20 M59.500 86 L65 26 M70 92 L82 48" {...finger} />
        {palm}
        <path d="M40 102 q12 8 28 2 M38 116 q8 10 6 20" {...fold} />
      </symbol>
      <symbol id="hand-point" viewBox="0 0 104 340">
        {arm}
        <path d="M37 90 L35 18" {...finger} strokeWidth={14.5} />
        {palm}
        <path d="M50 84 v18 M61 85 v17 M71 90 v12" {...finger} strokeWidth={12} />
        <path d="M44.500 82 v22 M55.500 80 v24 M66 82 v22" {...fold} />
        <path d="M32 122 Q46 110 60 114" {...finger} strokeWidth={13} />
        <path d="M34 129 Q48 118 63 121" {...fold} />
      </symbol>
      <symbol id="hand-peace" viewBox="0 0 104 340">
        {arm}
        <path d="M37 90 L26 24 M50 88 L62 20" {...finger} strokeWidth={14} />
        {palm}
        <path d="M61 86 v18 M71 91 v12" {...finger} strokeWidth={12} />
        <path d="M55 84 v22 M66 84 v21" {...fold} />
        <path d="M32 122 Q48 110 63 113" {...finger} strokeWidth={13} />
        <path d="M34 129 Q50 118 66 120" {...fold} />
      </symbol>
    </svg>
  );
}

export const paint = (l: Look) => ({ "--skin": skins[l.skin] ?? skins[0], "--sleeve": sleeves[l.sleeve] ?? sleeves[0] }) as CSSProperties;

export function Hand({ look, className, style }: { look: Look; className?: string; style?: CSSProperties }) {
  return (
    <svg className={`hand ${className ?? ""}`} style={{ ...paint(look), ...style }} viewBox="0 0 104 340" aria-hidden="true">
      <use href={`#hand-${poses[look.pose] ?? "open"}`} />
    </svg>
  );
}
