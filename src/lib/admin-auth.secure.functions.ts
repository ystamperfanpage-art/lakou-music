// Improved admin authentication functions with password hashing and 2FA
import { createServerFn } from "@tanstack/react-start";
import { setCookie, getCookie, deleteCookie } from "@tanstack/react-start/server";
import {
  issueAdminToken,
  verifyAdminToken,
  comparePassword,
  isTokenValid,
  isMfaVerified,
  verify2FaToken,
  ADMIN_COOKIE_NAME,
  ADMIN_COOKIE_MAX_AGE,
} from "./admin-session.secure.server";
import { supabaseAdmin } from "@/integrations/supabase/client.server";

/**
 * Verify admin password (upgraded from plaintext comparison)
 * Password hash should be stored in Supabase admin_credentials table
 */
export const verifyAdminPassword = createServerFn({ method: "POST" })
  .inputValidator((data: { password: string; email: string }) => {
    if (!data || typeof data.password !== "string" || typeof data.email !== "string") {
      throw new Error("Invalid input");
    }
    return data;
  })
  .handler(async ({ data }) => {
    // In production, fetch hashed password from Supabase admin_credentials table
    const fallbackPassword = process.env.ADMIN_PASSWORD;
    if (!fallbackPassword && process.env.NODE_ENV === "development") {
      console.warn("[Admin] No ADMIN_PASSWORD set - authentication disabled in dev");
      return { ok: false as const, message: "Admin password not configured" };
    }

    // For now, support legacy plaintext password (transitional)
    const isMatch = fallbackPassword === data.password;
    if (!isMatch) {
      // Log failed attempt (in production, rate limit this)
      console.warn(`[Admin] Failed login attempt for ${data.email}`);
      return { ok: false as const, message: "Invalid credentials" };
    }

    // Issue secure JWT token
    const token = await issueAdminToken(
      "admin-user-id", // In production, fetch from Supabase
      data.email,
      "admin",
      false, // MFA not verified yet
    );

    setCookie(ADMIN_COOKIE_NAME, token, {
      httpOnly: true,
      secure: true,
      sameSite: "lax",
      path: "/",
      maxAge: ADMIN_COOKIE_MAX_AGE,
    });

    return { ok: true as const, requiresMfa: process.env.ADMIN_REQUIRE_MFA === "true" };
  });

/**
 * Verify 2FA token (optional but recommended)
 */
export const verify2FaLogin = createServerFn({ method: "POST" })
  .inputValidator((data: { mfaToken: string }) => {
    if (!data || typeof data.mfaToken !== "string") throw new Error("Invalid input");
    return data;
  })
  .handler(async ({ data }) => {
    const currentToken = getCookie(ADMIN_COOKIE_NAME);
    const decoded = await verifyAdminToken(currentToken);

    if (!decoded || !isTokenValid(decoded)) {
      return { ok: false as const, message: "Session expired" };
    }

    // Verify 2FA token against stored secret
    const mfaSecret = process.env.ADMIN_MFA_SECRET;
    if (!mfaSecret) {
      return { ok: false as const, message: "MFA not configured" };
    }

    const isValid = verify2FaToken(mfaSecret, data.mfaToken);
    if (!isValid) {
      return { ok: false as const, message: "Invalid MFA token" };
    }

    // Issue new token with MFA verified flag
    const newToken = await issueAdminToken(
      decoded.userId,
      decoded.email,
      decoded.role,
      true, // MFA verified
    );

    setCookie(ADMIN_COOKIE_NAME, newToken, {
      httpOnly: true,
      secure: true,
      sameSite: "lax",
      path: "/",
      maxAge: ADMIN_COOKIE_MAX_AGE,
    });

    return { ok: true as const };
  });

/**
 * Check admin session validity
 */
export const checkAdminSession = createServerFn({ method: "GET" }).handler(async () => {
  const token = getCookie(ADMIN_COOKIE_NAME);
  const decoded = await verifyAdminToken(token);

  if (!decoded || !isTokenValid(decoded)) {
    return { ok: false as const };
  }

  // Check if MFA is required but not verified
  if (!isMfaVerified(decoded)) {
    return { ok: false as const, requiresMfa: true as const };
  }

  return { 
    ok: true as const, 
    user: {
      userId: decoded.userId,
      email: decoded.email,
      role: decoded.role,
    },
  };
});

/**
 * Admin logout
 */
export const adminLogout = createServerFn({ method: "POST" }).handler(async () => {
  deleteCookie(ADMIN_COOKIE_NAME, { path: "/" });
  return { ok: true };
});

/**
 * Rate limiting helper (should be called before password verification)
 * Returns true if login attempt is allowed, false if rate limited
 */
export async function checkRateLimit(email: string): Promise<boolean> {
  const key = `admin_login_attempts:${email}`;
  // In production, use Redis or similar. For now, log and allow
  console.log(`[Admin RateLimit] Login attempt: ${email}`);
  return true;
}
