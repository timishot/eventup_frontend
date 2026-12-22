// Every event is in Nigeria, which is one hour ahead of UTC all year round.
const zone = "Africa/Lagos";
const f = (o: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat("en-GB", { timeZone: zone, ...o });
const day = f({ weekday: "long", day: "numeric", month: "long" });
const short = f({ weekday: "short", day: "numeric", month: "short" });
const clock = f({ hour: "numeric", minute: "2-digit", hour12: true });
const iso = new Intl.DateTimeFormat("sv-SE", { timeZone: zone, dateStyle: "short", timeStyle: "short" });

export const longDay = (t: number) => day.format(t).replace(",", "");
export const shortDay = (t: number) => short.format(t).replace(",", "");
export const hour = (t: number) => clock.format(t).replace(":00", "").replace(/\s/g, "").toLowerCase();
/** "2027-01-08T18:00" in Lagos, which is what a date field in a form uses. */
export const toField = (t: number) => iso.format(t).replace(" ", "T");
export const fromField = (s: string) =>
  /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(s) ? Date.parse(`${s}:00+01:00`) : NaN;
export const naira = (n: number) => (n ? `₦${n.toLocaleString("en-GB")}` : "Free");
