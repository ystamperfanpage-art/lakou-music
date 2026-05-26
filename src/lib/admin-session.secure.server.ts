// Secure admin session management with hashed passwords and 2FA support
import { SignJWT, jwtVerify } from 'jose';
import * as bcrypt from 'bcrypt';

const ADMIN_COOKIE_NAME = 'admin_session';
const ADMIN_COOKIE_MAX_AGE = 7 * 24 * 60 * 60; // 7 days
const JWT_SECRET = new TextEncoder().encode(process.env.JWT_SECRET_KEY || 'dev-secret-key-change-me');

interface AdminToken {
  userId: string;
  email: string;
  role: 'admin' | 'moderator';
  issuedAt: number;
  expiresAt: number;
  mfaVerified?: boolean;
}

/**
 * Hash a password using bcrypt
 */
export async function hashPassword(password: string): Promise<string> {
  const rounds = process.env.NODE_ENV === 'production' ? 12 : 10;
  return bcrypt.hash(password, rounds);
}

/**
 * Compare password to hash
 */
export async function comparePassword(password: string, hash: string): Promise<boolean> {
  return bcrypt.compare(password, hash);
}

/**
 * Generate a secure admin JWT token
 */
export async function issueAdminToken(
  userId: string,
  email: string,
  role: 'admin' | 'moderator' = 'admin',
  mfaVerified = false,
): Promise<string> {
  const now = Math.floor(Date.now() / 1000);
  const expiresAt = now + ADMIN_COOKIE_MAX_AGE;

  const token = await new SignJWT({
    userId,
    email,
    role,
    mfaVerified,
    issuedAt: now,
    expiresAt,
  } as AdminToken)
    .setProtectedHeader({ alg: 'HS256', typ: 'JWT' })
    .setIssuedAt(now)
    .setExpirationTime(expiresAt)
    .sign(JWT_SECRET);

  return token;
}

/**
 * Verify and decode admin JWT token
 */
export async function verifyAdminToken(token?: string): Promise<AdminToken | null> {
  if (!token) return null;

  try {
    const verified = await jwtVerify(token, JWT_SECRET);
    return verified.payload as AdminToken;
  } catch (e) {
    console.error('[Admin] Token verification failed:', (e as Error).message);
    return null;
  }
}

/**
 * Check if token is still valid and not expired
 */
export function isTokenValid(token: AdminToken | null): boolean {
  if (!token) return false;
  const now = Math.floor(Date.now() / 1000);
  return token.expiresAt > now;
}

/**
 * Check if MFA is required and verified
 */
export function isMfaVerified(token: AdminToken): boolean {
  const requireMfa = process.env.ADMIN_REQUIRE_MFA === 'true';
  if (!requireMfa) return true; // MFA not required
  return token.mfaVerified === true;
}

/**
 * Generate a 2FA secret and QR code URL for setup
 */
export function generate2FaSecret(adminEmail: string) {
  const speakeasy = require('speakeasy');
  const qrcode = require('qrcode');

  const secret = speakeasy.generateSecret({
    name: `Lakou Music Admin (${adminEmail})`,
    issuer: 'Lakou Music',
    length: 32,
  });

  return {
    secret: secret.base32,
    otpauth_url: secret.otpauth_url,
    async getQrCodeUrl() {
      return qrcode.toDataURL(secret.otpauth_url);
    },
  };
}

/**
 * Verify TOTP token
 */
export function verify2FaToken(secret: string, token: string): boolean {
  const speakeasy = require('speakeasy');
  return speakeasy.totp.verify({
    secret,
    encoding: 'base32',
    token,
    window: 2, //             windows (30 seconds each)Allow 
  });
}

export { ADMIN_COOKIE_NAME, ADMIN_COOKIE_MAX_AGE };
