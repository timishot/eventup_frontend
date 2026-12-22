// The colour of the sky over Lagos through the day: high up, and near the ground.
const stops: [number, string, string][] = [
  [0, "#060916", "#0f1629"], [3.5, "#080d1f", "#18233c"], [5, "#17223f", "#5a4a68"], [6, "#2c4166", "#b9806f"], [7.5, "#3f6488", "#a99f94"],
  [12, "#3b6a8f", "#7f9daa"], [16, "#38567d", "#a08a78"], [17.5, "#2f3563", "#b8683f"], [18.75, "#231f4a", "#96423a"], [20, "#12132f", "#46264a"], [22, "#0a0e22", "#1b2140"], [24, "#060916", "#0f1629"],
];
const parts = (c: string) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
const mix = (a: string, b: string, t: number) => `rgb(${parts(a).map((v, i) => Math.round(v + (parts(b)[i] - v) * t)).join(" ")})`;

export function sky(hour: number) {
  const h = ((hour % 24) + 24) % 24;
  const i = stops.findIndex(([at]) => at > h) - 1;
  const [a, b] = [stops[i], stops[i + 1]], t = (h - a[0]) / (b[0] - a[0]);
  return { "--high": mix(a[1], b[1], t), "--low": mix(a[2], b[2], t) } as Record<string, string>;
}
/** The hour in Lagos as a number, so half past six in the evening is 18.5. */
export const hourOf = (t: number) => ((t + 3_600_000) % 86_400_000) / 3_600_000;
/** Hours counted from noon, so an evening and the morning after it run in one line. */
export const nightOrder = (t: number) => (hourOf(t) + 12) % 24;
