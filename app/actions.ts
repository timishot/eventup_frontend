"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { all, batch, one, run } from "@/lib/db";
import { isKind, poses, skins, sleeves } from "@/lib/kinds";
import { allow, checkPassword, endSession, hashPassword, me, newId, startSession } from "@/lib/me";
import { isPhoto, photos, photosFor } from "@/lib/photos";
import { fromField } from "@/lib/time";

export type Said = { error?: string };
const HOUR = 3_600_000;
const slow = { error: "That's a lot in a short time. Wait a little, then try again." };
const stranger = { error: "Tell us your name first." };
const gone = { error: "That isn't there any more, or it isn't yours to change." };

// Everything below can be called by anyone with any value, so nothing is trusted until it has been through these.
// Control characters and the ones that flip text direction are dropped.
const line = (v: unknown, max: number) =>
  typeof v === "string" ? v.replace(/[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u2028-\u202e\u2060-\u2069\ufeff]/g, " ").replace(/\s+/g, " ").trim().slice(0, max) : "";
const text = (v: unknown, max: number) =>
  typeof v === "string" ? v.replace(/\r\n?/g, "\n").replace(/[\u0000-\u0009\u000b-\u001f\u007f-\u009f\u200b-\u200f\u2028-\u202e\u2060-\u2069\ufeff]/g, " ").replace(/\n{3,}/g, "\n\n").trim().slice(0, max) : "";
const id = (v: unknown) => (typeof v === "string" && /^[\w-]{1,40}$/.test(v) ? v : "");
const pick = (v: unknown, n: number) => (Number.isInteger(Number(v)) && v !== null && v !== "" && Number(v) >= 0 && Number(v) < n ? Number(v) : Math.floor(Math.random() * n));
const nameProblem = (name: string) =>
  name.length < 2 ? "Your name needs at least two letters." : /https?:|www\.|[@<>]|\.(com|net|org|ng)\b/i.test(name) ? "Just a name, please, with no links or addresses." : "";
const bump = (event: string) => ({ sql: "UPDATE events SET rev = rev + 1 WHERE id = ?", args: [event] });

/* ---- People ---- */

/** Joining as a guest: only a name, no email. */
export async function join(form: { name: string; skin?: number; sleeve?: number; pose?: number }): Promise<Said> {
  if (await me()) return {};
  const name = line(form?.name, 30);
  const problem = nameProblem(name);
  if (problem) return { error: problem };
  // High, because a whole audience can be on the same wifi.
  if (!(await allow("join", 400, 60))) return slow;
  const person = newId(16);
  await run("INSERT INTO people (id, name, skin, sleeve, pose, created) VALUES (?, ?, ?, ?, ?, ?)",
    [person, name, pick(form.skin, skins.length), pick(form.sleeve, sleeves.length), pick(form.pose, poses.length), Date.now()]);
  await startSession(person);
  return {};
}

const safeNext = (v: unknown) => (typeof v === "string" && /^\/(?![/\\])[\w\-/?=&#]*$/.test(v) ? v : "/you");

export async function signUp(_: Said, form: FormData): Promise<Said> {
  const who = await me();
  const name = line(form.get("name"), 30) || who?.name || "";
  const email = line(form.get("email"), 120).toLowerCase();
  const password = String(form.get("password") ?? "");
  const problem = nameProblem(name);
  if (problem) return { error: problem };
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) return { error: "That email address doesn't look right." };
  if (password.length < 8 || password.length > 200) return { error: "Use a password with at least 8 characters." };
  if (who?.member) redirect("/you");
  if (!(await allow("signup", 20, 60))) return slow;
  if (await one("SELECT 1 FROM people WHERE email = ?", [email])) return { error: "There is already an account with that email. Sign in instead." };
  const pass = await hashPassword(password);
  try {
    if (who) {
      // A guest keeps their events, votes and questions.
      if (!(await run("UPDATE people SET name = ?, email = ?, pass = ? WHERE id = ? AND pass IS NULL AND example = 0", [name, email, pass, who.id]))) return gone;
    } else {
      const person = newId(16);
      await run("INSERT INTO people (id, name, email, pass, skin, sleeve, pose, created) VALUES (?, ?, ?, ?, ?, ?, ?, ?)",
        [person, name, email, pass, pick(null, skins.length), pick(null, sleeves.length), 0, Date.now()]);
      await startSession(person);
    }
  } catch (e) {
    if (String(e).includes("UNIQUE")) return { error: "There is already an account with that email. Sign in instead." };
    throw e;
  }
  redirect(safeNext(form.get("next")));
}

export async function signIn(_: Said, form: FormData): Promise<Said> {
  const email = line(form.get("email"), 120).toLowerCase();
  const password = String(form.get("password") ?? "").slice(0, 200);
  if (!(await allow("signin", 40, 15)) || !(await allow("signin-email", 8, 15, email))) return { error: "Too many tries. Wait fifteen minutes, then try again." };
  const row = await one<{ id: string; pass: string }>("SELECT id, pass FROM people WHERE email = ?", [email]);
  if (!(await checkPassword(password, row?.pass))) return { error: "That email and password don't match." };
  await endSession();
  await startSession(row!.id);
  redirect(safeNext(form.get("next")));
}

export async function signOut() {
  await endSession();
  redirect("/");
}

export async function saveMe(form: { name: string; skin: number; sleeve: number; pose: number }): Promise<Said> {
  const who = await me();
  if (!who) return stranger;
  const name = line(form?.name, 30);
  const problem = nameProblem(name);
  if (problem) return { error: problem };
  await run("UPDATE people SET name = ?, skin = ?, sleeve = ?, pose = ? WHERE id = ?",
    [name, pick(form.skin, skins.length), pick(form.sleeve, sleeves.length), pick(form.pose, poses.length), who.id]);
  revalidatePath("/", "layout");
  return {};
}

const wipeEvent = (event: string) => [
  "DELETE FROM votes WHERE poll IN (SELECT id FROM polls WHERE event = ?)",
  "DELETE FROM choices WHERE poll IN (SELECT id FROM polls WHERE event = ?)",
  "DELETE FROM polls WHERE event = ?",
  "DELETE FROM seconds WHERE question IN (SELECT id FROM questions WHERE event = ?)",
  "DELETE FROM questions WHERE event = ?",
  "DELETE FROM going WHERE event = ?",
  "DELETE FROM events WHERE id = ?",
].map((sql) => ({ sql, args: [event] }));

export async function removeMe() {
  const who = await me();
  if (!who) return;
  const events = await all<{ id: string }>("SELECT id FROM events WHERE host = ?", [who.id]);
  await batch([
    ...events.flatMap((e) => wipeEvent(e.id)),
    ...[
      "UPDATE events SET rev = rev + 1 WHERE id IN (SELECT event FROM questions WHERE person = ?1 UNION SELECT p.event FROM votes v JOIN polls p ON p.id = v.poll WHERE v.person = ?1)",
      "DELETE FROM seconds WHERE person = ?1 OR question IN (SELECT id FROM questions WHERE person = ?1)",
      "DELETE FROM questions WHERE person = ?1", "DELETE FROM votes WHERE person = ?1", "DELETE FROM going WHERE person = ?1",
      "DELETE FROM follows WHERE follower = ?1 OR followee = ?1", "DELETE FROM sessions WHERE person = ?1", "DELETE FROM people WHERE id = ?1",
    ].map((sql) => ({ sql, args: [who.id] })),
  ]);
  await endSession();
  redirect("/");
}

export async function follow(person: string, on: boolean): Promise<Said> {
  const who = await me();
  if (!who) return stranger;
  if (on) await run("INSERT OR IGNORE INTO follows SELECT ?1, id FROM people WHERE id = ?2 AND id <> ?1 AND EXISTS (SELECT 1 FROM events WHERE host = ?2)", [who.id, id(person)]);
  else await run("DELETE FROM follows WHERE follower = ? AND followee = ?", [who.id, id(person)]);
  revalidatePath(`/p/${id(person)}`);
  return {};
}

/* ---- Events ---- */

/** Says you're going, or not any more. The limit is part of the same command, so two people can't both take the last place. */
export async function raise(event: string, up: boolean): Promise<Said> {
  const who = await me();
  if (!who) return stranger;
  if (!up) await run("DELETE FROM going WHERE event = ? AND person = ?", [id(event), who.id]);
  else {
    const n = await run(
      `INSERT INTO going SELECT e.id, ?1, ?2 FROM events e WHERE e.id = ?3 AND (e.every IS NOT NULL OR e.ends > ?2)
         AND (e.room IS NULL OR (SELECT count(*) FROM going g WHERE g.event = e.id AND g.person <> ?1) < e.room)
       ON CONFLICT DO NOTHING`, [who.id, Date.now(), id(event)]);
    if (!n && !(await one("SELECT 1 FROM going WHERE event = ? AND person = ?", [id(event), who.id]))) {
      const e = await one<{ ends: number; every: number | null }>("SELECT ends, every FROM events WHERE id = ?", [id(event)]);
      return { error: !e ? "That event isn't there any more." : !e.every && e.ends <= Date.now() ? "This event is over." : "It's full. Check back later, as places do open up." };
    }
  }
  revalidatePath(`/e/${id(event)}`);
  return {};
}

export async function saveEvent(_: Said, form: FormData): Promise<Said> {
  const who = await me();
  if (!who?.member) return { error: "Sign in to run an event." };
  const old = id(form.get("id"));
  const title = line(form.get("title"), 70);
  const about = text(form.get("about"), 1500);
  const place = line(form.get("place"), 100);
  const kind = form.get("kind");
  const starts = fromField(`${line(form.get("day"), 10)}T${line(form.get("from"), 5)}`);
  let ends = fromField(`${line(form.get("day"), 10)}T${line(form.get("until"), 5)}`);
  // "8pm until 2am" finishes the next day.
  if (ends <= starts) ends += 24 * HOUR;
  const number = (k: string) => { const s = line(form.get(k), 12).replace(/[,\s₦]/g, ""); return s === "" ? 0 : /^\d+$/.test(s) ? Number(s) : NaN; };
  const price = number("price"), room = number("room");
  const link = line(form.get("link"), 300);
  if (title.length < 3) return { error: "Give it a title of at least three letters." };
  if (!isKind(kind)) return { error: "Choose what kind of event it is." };
  if (!Number.isFinite(starts) || !Number.isFinite(ends)) return { error: "Choose the day and both times." };
  if (starts < Date.now() - (old ? 24 * HOUR : 0)) return { error: "That time has already passed." };
  if (starts > Date.now() + 730 * 24 * HOUR) return { error: "Choose a day in the next two years." };
  if (place.length < 3) return { error: "Say where it is." };
  if (about.length < 20) return { error: "Say a little more about it, at least a sentence." };
  if (!(price >= 0 && price <= 10_000_000)) return { error: "Write the price as a number, or leave it empty if it's free." };
  if (!(room >= 0 && room <= 100_000)) return { error: "Write the number of places as a number, or leave it empty for no limit." };
  if (link && !(/^https:\/\/[^\s"'<>]+\.[^\s"'<>]+$/.test(link) && URL.canParse(link))) return { error: "The link needs to start with https://" };
  const wanted = form.get("photo");
  const photo = isPhoto(wanted) && photos[wanted].kind === kind ? wanted : photosFor(kind)[0];
  const values = [title, about, place, kind, photo, starts, ends, price, room || null, link || null];
  let to = old;
  if (old) {
    const n = await run("UPDATE events SET title = ?, about = ?, place = ?, kind = ?, photo = ?, starts = ?, ends = ?, price = ?, room = ?, link = ? WHERE id = ? AND host = ? AND every IS NULL", [...values, old, who.id]);
    if (!n) return gone;
  } else {
    if (!(await allow("event", 10, 60, who.id))) return slow;
    to = newId(6);
    await run("INSERT INTO events (title, about, place, kind, photo, starts, ends, price, room, link, id, host, created) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)", [...values, to, who.id, Date.now()]);
  }
  revalidatePath("/");
  redirect(`/e/${to}`);
}

export async function removeEvent(event: string): Promise<Said> {
  const who = await me();
  if (!who || !(await one("SELECT 1 FROM events WHERE id = ? AND host = ? AND every IS NULL", [id(event), who.id]))) return gone;
  await batch(wipeEvent(id(event)));
  revalidatePath("/");
  redirect("/you");
}

/* ---- The room ---- */

const live = "(e.every IS NOT NULL OR e.ends > ?)";

export async function vote(poll: string, choice: string): Promise<Said> {
  const who = await me();
  if (!who) return stranger;
  const n = await run(
    `INSERT INTO votes SELECT p.id, ?, c.id, ? FROM polls p JOIN choices c ON c.poll = p.id JOIN events e ON e.id = p.event
     WHERE p.id = ? AND c.id = ? AND p.open = 1 AND ${live} ON CONFLICT (poll, person) DO UPDATE SET choice = excluded.choice`,
    [who.id, Date.now(), id(poll), id(choice), Date.now()]);
  if (!n) return { error: "This poll is closed." };
  await run("UPDATE events SET rev = rev + 1 WHERE id = (SELECT event FROM polls WHERE id = ?)", [id(poll)]);
  return {};
}

export async function ask(event: string, words: string): Promise<Said> {
  const who = await me();
  if (!who) return stranger;
  const q = line(words, 200);
  if (q.length < 5) return { error: "Write your question first." };
  if (!(await allow("ask", 12, 10, who.id))) return slow;
  const n = await run(`INSERT INTO questions (id, event, person, text, created) SELECT ?, e.id, ?, ?, ? FROM events e WHERE e.id = ? AND ${live}`, [newId(), who.id, q, Date.now(), id(event), Date.now()]);
  if (!n) return { error: "This event is over, so questions are closed." };
  await batch([bump(id(event))]);
  return {};
}

/** "I want to know that too." */
export async function second(question: string, on: boolean): Promise<Said> {
  const who = await me();
  if (!who) return stranger;
  const n = on
    ? await run("INSERT OR IGNORE INTO seconds SELECT id, ?1 FROM questions WHERE id = ?2 AND person <> ?1", [who.id, id(question)])
    : await run("DELETE FROM seconds WHERE question = ? AND person = ?", [id(question), who.id]);
  if (n) await run("UPDATE events SET rev = rev + 1 WHERE id = (SELECT event FROM questions WHERE id = ?)", [id(question)]);
  return {};
}

/** For the person running the event. An empty answer means it was answered out loud. */
export async function answer(question: string, words: string): Promise<Said> {
  const who = await me();
  if (!who) return gone;
  const n = await run("UPDATE questions SET answer = ?, done = 1 WHERE id = ? AND event IN (SELECT id FROM events WHERE host = ?)", [line(words, 400) || null, id(question), who.id]);
  if (!n) return gone;
  await run("UPDATE events SET rev = rev + 1 WHERE id = (SELECT event FROM questions WHERE id = ?)", [id(question)]);
  return {};
}

/** The person who asked can take a question back, and the person running the event can remove any. */
export async function removeQuestion(question: string): Promise<Said> {
  const who = await me();
  const row = who && (await one<{ event: string }>("SELECT q.event FROM questions q JOIN events e ON e.id = q.event WHERE q.id = ? AND (q.person = ? OR e.host = ?)", [id(question), who.id, who.id]));
  if (!row) return gone;
  await batch([
    { sql: "DELETE FROM seconds WHERE question = ?", args: [id(question)] },
    { sql: "DELETE FROM questions WHERE id = ?", args: [id(question)] },
    bump(row.event),
  ]);
  return {};
}

export async function addPoll(event: string, words: string, options: string[]): Promise<Said> {
  const who = await me();
  const q = line(words, 120);
  const list = [...new Set((Array.isArray(options) ? options : []).slice(0, 5).map((o) => line(o, 40)).filter(Boolean))];
  if (q.length < 3) return { error: "Write the question first." };
  if (list.length < 2) return { error: "Give people at least two different answers." };
  if (!who || !(await one("SELECT 1 FROM events WHERE id = ? AND host = ?", [id(event), who.id]))) return gone;
  if ((await one<{ n: number }>("SELECT count(*) AS n FROM polls WHERE event = ?", [id(event)]))!.n >= 20) return { error: "An event can have up to 20 polls. Remove one first." };
  const poll = newId();
  await batch([
    { sql: "INSERT INTO polls (id, event, text, created) VALUES (?, ?, ?, ?)", args: [poll, id(event), q, Date.now()] },
    ...list.map((o, i) => ({ sql: "INSERT INTO choices VALUES (?, ?, ?, ?)", args: [`${poll}-${i}`, poll, o, i] })),
    bump(id(event)),
  ]);
  return {};
}

export async function setPoll(poll: string, to: "open" | "closed" | "removed"): Promise<Said> {
  const who = await me();
  const row = who && (await one<{ event: string }>("SELECT p.event FROM polls p JOIN events e ON e.id = p.event WHERE p.id = ? AND e.host = ?", [id(poll), who.id]));
  if (!row) return gone;
  await batch([
    ...(to === "removed"
      ? ["DELETE FROM votes WHERE poll = ?", "DELETE FROM choices WHERE poll = ?", "DELETE FROM polls WHERE id = ?"].map((sql) => ({ sql, args: [id(poll)] }))
      : [{ sql: "UPDATE polls SET open = ? WHERE id = ?", args: [to === "open" ? 1 : 0, id(poll)] }]),
    bump(row.event),
  ]);
  return {};
}
