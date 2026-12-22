/** The kinds of event. Each one has its own photos, in photos.ts. */
export const kinds = {
  music: { label: "Music" },
  food: { label: "Food" },
  tech: { label: "Tech" },
  art: { label: "Art" },
  sport: { label: "Sport" },
  talks: { label: "Talks" },
} as const;
export type Kind = keyof typeof kinds;
export const kindList = Object.keys(kinds) as Kind[];
export const isKind = (k: unknown): k is Kind => typeof k === "string" && Object.hasOwn(kinds, k);

/** What a person's hand looks like in a poll. The numbers are saved, so only ever add to the end. */
export const skins = ["#4f2b1d", "#74452b", "#9a6038", "#c58b5b", "#eebf94"];
export const skinNames = ["Deep brown", "Brown", "Warm brown", "Tan", "Light"];
export const sleeves = ["#ffffff", "#f0412b", "#2b4bff", "#ffc91f", "#ff86bd", "#12211a"];
export const sleeveNames = ["White", "Red", "Blue", "Yellow", "Pink", "Black"];
export const poses = ["open", "point", "peace"] as const;
export const poseNames = ["Open hand", "One finger", "Two fingers"];
export type Look = { skin: number; sleeve: number; pose: number };
