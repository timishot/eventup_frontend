import "server-only";
import { mkdirSync } from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { createClient, type Client, type InValue } from "@libsql/client";
import { seed } from "./examples";

// Online: a hosted SQLite database (Turso), set with TURSO_DATABASE_URL and
// TURSO_AUTH_TOKEN. Otherwise: one file on this computer, in DATA_DIR or ./data.
const remote = process.env.TURSO_DATABASE_URL;

const tables = [
  `CREATE TABLE IF NOT EXISTS people (
    id TEXT PRIMARY KEY, name TEXT NOT NULL, email TEXT UNIQUE, pass TEXT,
    skin INTEGER NOT NULL, sleeve INTEGER NOT NULL, pose INTEGER NOT NULL,
    example INTEGER NOT NULL DEFAULT 0, created INTEGER NOT NULL)`,
  `CREATE TABLE IF NOT EXISTS sessions (token TEXT PRIMARY KEY, person TEXT NOT NULL, expires INTEGER NOT NULL)`,
  // "every" is only set on the example events: they come round again after that many days.
  // "rev" goes up whenever anything in the event's room changes.
  `CREATE TABLE IF NOT EXISTS events (
    id TEXT PRIMARY KEY, host TEXT NOT NULL, title TEXT NOT NULL, about TEXT NOT NULL, place TEXT NOT NULL,
    kind TEXT NOT NULL, photo TEXT NOT NULL, starts INTEGER NOT NULL, ends INTEGER NOT NULL, price INTEGER NOT NULL DEFAULT 0,
    room INTEGER, link TEXT, every INTEGER, rev INTEGER NOT NULL DEFAULT 1, created INTEGER NOT NULL)`,
  `CREATE TABLE IF NOT EXISTS going (event TEXT NOT NULL, person TEXT NOT NULL, created INTEGER NOT NULL, PRIMARY KEY (event, person))`,
  `CREATE TABLE IF NOT EXISTS polls (id TEXT PRIMARY KEY, event TEXT NOT NULL, text TEXT NOT NULL, open INTEGER NOT NULL DEFAULT 1, created INTEGER NOT NULL)`,
  `CREATE TABLE IF NOT EXISTS choices (id TEXT PRIMARY KEY, poll TEXT NOT NULL, text TEXT NOT NULL, pos INTEGER NOT NULL)`,
  // One vote per person per poll, whatever the app does.
  `CREATE TABLE IF NOT EXISTS votes (poll TEXT NOT NULL, person TEXT NOT NULL, choice TEXT NOT NULL, created INTEGER NOT NULL, PRIMARY KEY (poll, person))`,
  `CREATE TABLE IF NOT EXISTS questions (
    id TEXT PRIMARY KEY, event TEXT NOT NULL, person TEXT NOT NULL, text TEXT NOT NULL,
    answer TEXT, done INTEGER NOT NULL DEFAULT 0, created INTEGER NOT NULL)`,
  `CREATE TABLE IF NOT EXISTS seconds (question TEXT NOT NULL, person TEXT NOT NULL, PRIMARY KEY (question, person))`,
  `CREATE TABLE IF NOT EXISTS follows (follower TEXT NOT NULL, followee TEXT NOT NULL, PRIMARY KEY (follower, followee))`,
  `CREATE TABLE IF NOT EXISTS tries (key TEXT PRIMARY KEY, n INTEGER NOT NULL, until INTEGER NOT NULL)`,
  "CREATE INDEX IF NOT EXISTS events_ends ON events (ends)",
  "CREATE INDEX IF NOT EXISTS events_host ON events (host)",
  "CREATE INDEX IF NOT EXISTS going_person ON going (person)",
  "CREATE INDEX IF NOT EXISTS polls_event ON polls (event)",
  "CREATE INDEX IF NOT EXISTS choices_poll ON choices (poll)",
  "CREATE INDEX IF NOT EXISTS questions_event ON questions (event)",
  "CREATE INDEX IF NOT EXISTS follows_followee ON follows (followee)",
];

let ready: Promise<Client> | undefined;

async function open() {
  if (!remote && process.env.VERCEL) throw new Error("TURSO_DATABASE_URL is not set, so nothing can be saved.");
  let url = remote;
  if (!url) {
    const dir = process.env.DATA_DIR ?? path.join(process.cwd(), "data");
    mkdirSync(dir, { recursive: true });
    url = pathToFileURL(path.join(dir, "eventup.sqlite")).href;
  }
  const client = createClient({ url, authToken: remote ? process.env.TURSO_AUTH_TOKEN : undefined });
  if (!remote) await client.execute("PRAGMA journal_mode = WAL");
  await client.batch(tables, "write");
  // INSERT OR IGNORE, so two servers starting at once can't add the examples twice.
  const { rows } = await client.execute("SELECT 1 FROM events WHERE every IS NOT NULL LIMIT 1");
  if (!rows.length) await client.batch(seed(), "write");
  return client;
}

function db() {
  // If opening fails, let the next request try again.
  ready ??= open().catch((e) => {
    ready = undefined;
    throw e;
  });
  return ready;
}

export async function all<T>(sql: string, args: InValue[] = []) {
  // Copied into plain objects, as only those can be sent on to the browser.
  return (await (await db()).execute({ sql, args })).rows.map((r) => ({ ...r })) as unknown as T[];
}
export async function one<T>(sql: string, args: InValue[] = []) {
  return (await all<T>(sql, args))[0] as T | undefined;
}
/** Runs a change and says how many rows it touched, which is how the rules are enforced. */
export async function run(sql: string, args: InValue[] = []) {
  return (await (await db()).execute({ sql, args })).rowsAffected;
}
export async function batch(list: { sql: string; args: InValue[] }[]) {
  return (await db()).batch(list, "write");
}
