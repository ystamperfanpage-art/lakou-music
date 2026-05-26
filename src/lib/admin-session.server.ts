// Server-only helpers for the admin cookie session.
// Issued only after the ADMIN_PASSWORD check succeeds. Uses HMAC-SHA256
// over the password as signing key, so no extra secret is required.
import { createHmac, timingSafeEqual } from "node:crypto";

const COOKIE_NAME = "lakou_admin_session";
const TTL_SECONDS = 60 * 60 * 12; // 12h

function key(): string {
  const k = process.env.ADMIN_PASSWORD;
  if (!k) throw new Error("ADMIN_PASSWORD not configured");
  return k;
}

function sign(payload: string): string {
  return createHmac("sha256", key()).update(payload).digest("hex");
}

export function issueAdminToken(): string {
  const exp = Math.floor(Date.now() / 1000) + TTL_SECONDS;
  const payload = `admin.${exp}`;
  return `${payload}.${sign(payload)}`;
}

export function verifyAdminToken(token: string | undefined | null): boolean {
  if (!token) return false;
  const parts = token.split(".");
  if (parts.length !== 3) return false;
  const [scope, expStr, sig] = parts;
  if (scope !== "admin") return false;
  const exp = Number(expStr);
  if (!Number.isFinite(exp) || exp < Math.floor(Date.now() / 1000)) return false;
  const expected = sign(`${scope}.${expStr}`);
  try {
    return timingSafeEqual(Buffer.from(sig, "hex"), Buffer.from(expected, "hex"));
  } catch {
    return false;
  }
}

export const ADMIN_COOKIE_NAME = COOKIE_NAME;
export const ADMIN_COOKIE_MAX_AGE = TTL_SECONDS;
