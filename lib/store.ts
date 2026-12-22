import "server-only";
import { all, one } from "./db";
import type { Kind, Look } from "./kinds";

const DAY = 86_400_000;

type Row = {
  id: string; host: string; hostName: string; title: string; about: string; place: string; kind: Kind; photo: string;
  starts: number; ends: number; price: number; room: number | null; link: string | null;
  every: number | null; rev: number; going: number;
};
export type Up = Omit<Row, "every" | "rev"> & { example: boolean; over: boolean };
export type Person = Look & { id: string; name: string };

const columns = `e.id, e.host, h.name AS hostName, e.title, e.about, e.place, e.kind, e.photo, e.starts, e.ends, e.price, e.room, e.link, e.every, e.rev,
  (SELECT count(*) FROM going g WHERE g.event = e.id) AS going`;

/** Example events move on by four weeks each time they finish. */
function tidy({ every, rev: _, ...e }: Row): Up {
  if (every && e.ends < Date.now()) {
    const step = every * DAY;
    const by = Math.ceil((Date.now() - e.ends) / step) * step;
    e = { ...e, starts: e.starts + by, ends: e.ends + by };
  }
  return { ...e, example: Boolean(every), over: e.ends < Date.now() };
}
const soonest = (a: Up, b: Up) => a.starts - b.starts;

export async function upcoming() {
  const events = await all<Row>(`SELECT ${columns} FROM events e JOIN people h ON h.id = e.host WHERE e.every IS NOT NULL OR e.ends > ? ORDER BY e.starts LIMIT 120`, [Date.now()]);
  return events.map(tidy).sort(soonest).map(({ about: _a, link: _l, ...e }) => e);
}
export type Listed = Awaited<ReturnType<typeof upcoming>>[number];

export async function getEvent(id: string) {
  const row = await one<Row>(`SELECT ${columns} FROM events e JOIN people h ON h.id = e.host WHERE e.id = ?`, [id]);
  return row ? tidy(row) : null;
}
export const getCrowd = (event: string) =>
  all<Person>("SELECT p.id, p.name, p.skin, p.sleeve, p.pose FROM going g JOIN people p ON p.id = g.person WHERE g.event = ? ORDER BY g.created LIMIT 400", [event]);

/** What this person is going to, runs and follows. */
export async function mine(person: string) {
  const list = async (where: string) =>
    (await all<Row>(`SELECT ${columns} FROM events e JOIN people h ON h.id = e.host WHERE ${where} ORDER BY e.starts DESC LIMIT 100`, [person])).map(tidy).sort(soonest);
  const [going, runs, follows, suggested] = await Promise.all([
    list("e.id IN (SELECT event FROM going WHERE person = ?)"),
    list("e.host = ?"),
    all<Person>("SELECT p.id, p.name, p.skin, p.sleeve, p.pose FROM follows f JOIN people p ON p.id = f.followee WHERE f.follower = ? ORDER BY p.name", [person]),
    all<Person>(
      `SELECT DISTINCT p.id, p.name, p.skin, p.sleeve, p.pose FROM going g JOIN events e ON e.id = g.event JOIN people p ON p.id = e.host
       WHERE g.person = ?1 AND p.id <> ?1 AND p.id NOT IN (SELECT followee FROM follows WHERE follower = ?1) LIMIT 6`, [person]),
  ]);
  return { going, runs, follows, suggested };
}

/** A public page. Only people who run events have one, so guests are never listed. */
export async function getHost(id: string, viewer?: string) {
  const [person, events] = await Promise.all([
    one<Person & { followers: number; following: number }>(
      `SELECT p.id, p.name, p.skin, p.sleeve, p.pose, (SELECT count(*) FROM follows WHERE followee = p.id) AS followers,
         EXISTS (SELECT 1 FROM follows WHERE followee = p.id AND follower = ?) AS following
       FROM people p WHERE p.id = ? AND EXISTS (SELECT 1 FROM events WHERE host = p.id)`, [viewer ?? "", id]),
    all<Row>(`SELECT ${columns} FROM events e JOIN people h ON h.id = e.host WHERE e.host = ? ORDER BY e.starts DESC LIMIT 60`, [id]),
  ]);
  return person ? { ...person, following: Boolean(person.following), events: events.map(tidy).sort(soonest) } : null;
}

export type Room = {
  v: number;
  polls: { id: string; text: string; open: boolean; mine: string | null; total: number; choices: { id: string; text: string; n: number; hands: (Look & { me: boolean })[] }[] }[];
  questions: { id: string; text: string; by: string; own: boolean; seconds: number; mine: boolean; answer: string | null; done: boolean }[];
};

export const roomRev = async (event: string) => (await one<{ rev: number }>("SELECT rev FROM events WHERE id = ?", [event]))?.rev;

/** Everything live in an event's room, as this person sees it. Who voted for what is never sent. */
export async function getRoom(event: string, viewer = ""): Promise<Room | null> {
  const v = await roomRev(event);
  if (v === undefined) return null;
  // Visitors' questions on an example event disappear after a day, as nobody is there to look after them.
  const fresh = "(p.example = 1 OR e.every IS NULL OR q.created > ?)";
  const [polls, choices, hands, questions] = await Promise.all([
    all<{ id: string; text: string; open: number }>("SELECT id, text, open FROM polls WHERE event = ? ORDER BY created DESC LIMIT 20", [event]),
    all<{ id: string; poll: string; text: string; n: number; mine: number }>(
      `SELECT c.id, c.poll, c.text, (SELECT count(*) FROM votes v WHERE v.choice = c.id) AS n,
         EXISTS (SELECT 1 FROM votes v WHERE v.choice = c.id AND v.person = ?) AS mine
       FROM choices c JOIN polls p ON p.id = c.poll WHERE p.event = ? ORDER BY c.pos`, [viewer, event]),
    all<Look & { choice: string; me: number }>(
      `SELECT * FROM (SELECT v.choice, w.skin, w.sleeve, w.pose, v.person = ?1 AS me,
           row_number() OVER (PARTITION BY v.choice ORDER BY v.person = ?1 DESC, v.created) AS i
         FROM votes v JOIN people w ON w.id = v.person JOIN polls p ON p.id = v.poll WHERE p.event = ?2) WHERE i <= 30`, [viewer, event]),
    all<{ id: string; text: string; by: string; own: number; seconds: number; mine: number; answer: string | null; done: number }>(
      `SELECT q.id, q.text, p.name AS "by", q.person = ? AS own, q.answer, q.done,
         (SELECT count(*) FROM seconds s WHERE s.question = q.id) AS seconds,
         EXISTS (SELECT 1 FROM seconds s WHERE s.question = q.id AND s.person = ?) AS mine
       FROM questions q JOIN people p ON p.id = q.person JOIN events e ON e.id = q.event
       WHERE q.event = ? AND ${fresh} ORDER BY q.done, seconds DESC, q.created LIMIT 100`, [viewer, viewer, event, Date.now() - DAY]),
  ]);
  return {
    v,
    polls: polls.map((p) => {
      const list = choices.filter((c) => c.poll === p.id);
      return {
        id: p.id, text: p.text, open: Boolean(p.open), mine: list.find((c) => c.mine)?.id ?? null, total: list.reduce((n, c) => n + c.n, 0),
        choices: list.map((c) => ({ id: c.id, text: c.text, n: c.n, hands: hands.filter((h) => h.choice === c.id).map(({ skin, sleeve, pose, me }) => ({ skin, sleeve, pose, me: Boolean(me) })) })),
      };
    }),
    questions: questions.map((q) => ({ ...q, own: Boolean(q.own), mine: Boolean(q.mine), done: Boolean(q.done) })),
  };
}
