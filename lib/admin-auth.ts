import { compare } from "bcryptjs";
import { createHash, randomBytes, timingSafeEqual } from "node:crypto";
import { getLeadDatabase } from "./lead-store";

export const ADMIN_COOKIE = "yha_admin_session";
export const SESSION_SECONDS = 12 * 60 * 60;
const digest = (value: string) => createHash("sha256").update(value).digest("hex");

function credentials() {
  const username = process.env.ADMIN_USERNAME;
  const passwordHash = process.env.ADMIN_PASSWORD_HASH;
  if (!username || !passwordHash || !/^\$2[aby]\$\d\d\$/.test(passwordHash)) throw new Error("ADMIN_NOT_CONFIGURED");
  return { username, passwordHash, tag: digest(`${username}:${passwordHash}`) };
}

export function isAdminConfigured() {
  try { credentials(); return true; } catch { return false; }
}

export async function verifyAdmin(username: string, password: string) {
  const configured = credentials();
  const sameName = timingSafeEqual(Buffer.from(digest(username)), Buffer.from(digest(configured.username)));
  const correctPassword = await compare(password, configured.passwordHash);
  return sameName && correctPassword;
}

export async function createAdminSession() {
  const configured = credentials();
  const token = randomBytes(32).toString("hex");
  const db = await getLeadDatabase();
  const now = Date.now();
  await db.batch([
    { sql: "DELETE FROM admin_sessions WHERE expires_at <= ? OR credential_tag <> ?", args: [now, configured.tag] },
    { sql: "INSERT INTO admin_sessions(token_hash, credential_tag, expires_at) VALUES (?, ?, ?)", args: [digest(token), configured.tag, now + SESSION_SECONDS * 1000] },
  ], "write");
  return token;
}

export async function validAdminSession(token: string | undefined) {
  if (!token || !/^[a-f0-9]{64}$/.test(token) || !isAdminConfigured()) return false;
  const db = await getLeadDatabase();
  const result = await db.execute({ sql: "SELECT 1 FROM admin_sessions WHERE token_hash = ? AND credential_tag = ? AND expires_at > ?", args: [digest(token), credentials().tag, Date.now()] });
  return result.rows.length === 1;
}

export async function revokeAdminSession(token: string | undefined) {
  if (!token) return;
  const db = await getLeadDatabase();
  await db.execute({ sql: "DELETE FROM admin_sessions WHERE token_hash = ?", args: [digest(token)] });
}

export async function allowLogin(key: string, maximum = 10) {
  const db = await getLeadDatabase();
  const now = Date.now();
  const result = await db.execute({
    sql: `INSERT INTO admin_login_attempts(key, attempts, reset_at) VALUES (?, 1, ?)
      ON CONFLICT(key) DO UPDATE SET attempts = CASE WHEN reset_at <= ? THEN 1 ELSE attempts + 1 END,
      reset_at = CASE WHEN reset_at <= ? THEN excluded.reset_at ELSE reset_at END RETURNING attempts`,
    args: [digest(key), now + 15 * 60 * 1000, now, now],
  });
  return Number(result.rows[0].attempts) <= maximum;
}

export function sameOriginRequest(request: Request) {
  const origin = request.headers.get("origin");
  if (!origin) return false;
  try {
    const supplied = new URL(origin);
    // Next.js may use an internal hostname in request.url behind its Node server.
    const host = request.headers.get("host") || new URL(request.url).host;
    const protocol = process.env.VERCEL ? "https:" : new URL(request.url).protocol;
    return supplied.host === host && supplied.protocol === protocol;
  } catch { return false; }
}
