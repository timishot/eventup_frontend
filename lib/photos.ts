import type { Kind } from "./kinds";

/** Free photos from Unsplash. "at" is the part to keep in view when the photo is cropped. */
export const photos = {
  sunset: { by: "Namnso Ukpanah", page: "6UqJTfoXIq8", kind: null, at: "70% 60%", alt: "Sunset over the rooftops of Lagos" },
  drums: { by: "Ayoola Salako", page: "-CbZOW9jowM", kind: "music", at: "52% 40%", alt: "A man playing two red drums on a stage in Lagos" },
  stage: { by: "Gbenga Onalaja", page: "JONgZr78x-U", kind: "music", at: "50% 60%", alt: "A crowd in front of a stage lit in red" },
  cook: { by: "Evgeniy Smersh", page: "FDmkugolVAA", kind: "food", at: "42% 50%", alt: "A cook watching a tall fire at night" },
  grill: { by: "Iulian Aghei", page: "q_xW-2ICvfA", kind: "food", at: "50% 60%", alt: "Flames coming through a grill" },
  screens: { by: "Mohammad Rahmani", page: "_Fx34KeqIEw", kind: "tech", at: "48% 45%", alt: "Someone writing code in a dark room" },
  headphones: { by: "Jefferson Santos", page: "9SoCnyQmkzI", kind: "tech", at: "35% 40%", alt: "Someone with headphones on, in front of a screen of code" },
  pots: { by: "Nijwam Swargiary", page: "2fU3jL_m0KQ", kind: "art", at: "50% 60%", alt: "Rows of clay pots, barely lit" },
  clay: { by: "Anne Nygård", page: "r_b9KWGWOo0", kind: "art", at: "68% 50%", alt: "A hand carving a line into wet clay" },
  bridge: { by: "Ben Iwara", page: "ri22VY7Cm8U", kind: "sport", at: "42% 45%", alt: "The Lekki to Ikoyi bridge against a pale gold sky" },
  runner: { by: "Scott Moon", page: "dirjFXPH6qw", kind: "sport", at: "42% 70%", alt: "Someone running past a lake with the sun low behind them" },
  mic: { by: "Matthias Wagner", page: "QrqeusbpFMM", kind: "talks", at: "42% 50%", alt: "A microphone on a stand in deep blue light" },
  room: { by: "Kane Reinholdtsen", page: "LETdkk7wHQk", kind: "talks", at: "45% 45%", alt: "A microphone in front of a full room" },
} as const satisfies Record<string, { by: string; page: string; kind: Kind | null; at: string; alt: string }>;

export type Photo = keyof typeof photos;
export const isPhoto = (p: unknown): p is Photo => typeof p === "string" && Object.hasOwn(photos, p);
export const photosFor = (kind: Kind) => (Object.keys(photos) as Photo[]).filter((p) => photos[p].kind === kind);
/** The chosen photo, or the first one for that kind of event if it is missing. */
export const photoOf = (e: { photo: string; kind: Kind }): Photo => (isPhoto(e.photo) ? e.photo : photosFor(e.kind)[0]);
