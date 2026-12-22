import "server-only";
import { createHash, randomBytes, scrypt, timingSafeEqual } from "node:crypto";
import { cache } from "react";
import { cookies, headers } from "next/headers";
import { one, run } from "./db";
import type { Look } from "./kinds";

const COOKIE = "eventup";
const DAYS = 90;
const sha = (s: string) => createHash("sha256").update(s).digest("hex");

/** Short, easy to read out loud, and without letters that look alike. */
export function newId(length = 10) {
  const letters = "23456789abcdefghjkmnpqrstuvwxyz";
  let id = "";
  while (id.length < length) for (const b of randomBytes(length)) if (b < 248 && id.length < length) id += letters[b % 31];
  return id;
}

export type Me = Look & { id: string; name: string; member: boolean };

/** Whoever this browser belongs to: a member, a guest who only gave a name, or nobody yet. */
export const me = cache(async (): Promise<Me | null> => {
  const token = (await cookies()).get(COOKIE)?.value;
  if (!token) return null;
  const row = await one<Look & { id: string; name: string; member: number }>(
    `SELECT p.id, p.name, p.skin, p.sleeve, p.pose, p.pass IS NOT NULL AS member
     FROM sessions s JOIN people p ON p.id = s.person WHERE s.token = ? AND s.expires > ?`,
    [sha(token), Date.now()],
  );
  return row ? { ...row, member: Boolean(row.member) } : null;
});

/** Only a fingerprint of the token is saved, so a copy of the database can't be used to sign in. */
export async function startSession(person: string) {
  const token = randomBytes(32).toString("base64url");
  await run("INSERT INTO sessions VALUES (?, ?, ?)", [sha(token), person, Date.now() + DAYS * 86_400_000]);
  (await cookies()).set(COOKIE, token, {
    httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax", path: "/", maxAge: DAYS * 86_400,
  });
}
export async function endSession() {
  const jar = await cookies();
  const token = jar.get(COOKIE)?.value;
  if (token) await run("DELETE FROM sessions WHERE token = ?", [sha(token)]);
  jar.delete(COOKIE);
}

const stretch = (password: string, salt: string) =>
  new Promise<Buffer>((ok, no) =>
    scrypt(password.normalize("NFKC"), salt, 32, { N: 32768, r: 8, p: 1, maxmem: 64 * 1024 * 1024 }, (e, k) => (e ? no(e) : ok(k))));
export async function hashPassword(password: string) {
  const salt = randomBytes(16).toString("base64url");
  return `${salt}.${(await stretch(password, salt)).toString("base64url")}`;
}
/** Takes the same time whether or not the account exists, so it can't be used to find out who has one. */
export async function checkPassword(password: string, saved: string | null | undefined) {
  const [salt, key] = (saved ?? `nobody.${"A".repeat(43)}`).split(".");
  const same = timingSafeEqual(await stretch(password, salt), Buffer.from(key, "base64url"));
  return same && Boolean(saved);
}

/** False once something has been tried too often. */
export async function allow(what: string, limit: number, minutes: number, who?: string) {
  const h = await headers();
  const ip = h.get("x-real-ip") ?? h.get("x-forwarded-for")?.split(",")[0].trim() ?? "local";
  const key = sha(`${what}|${who ?? ip}`);
  const now = Date.now();
  const row = await one<{ n: number }>(
    `INSERT INTO tries VALUES (?, 1, ?) ON CONFLICT (key) DO UPDATE SET
       n = CASE WHEN until < ? THEN 1 ELSE n + 1 END, until = CASE WHEN until < ? THEN excluded.until ELSE until END
     RETURNING n`,
    [key, now + minutes * 60_000, now, now],
  );
  return (row?.n ?? 1) <= limit;
}
