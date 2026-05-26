// Simple in-memory rate limiter (for development; use Redis in production)
import { createServerFn } from '@tanstack/react-start';

interface RateLimitEntry {
  count: number;
  resetAt: number;
}

const rateLimitStore = new Map<string, RateLimitEntry>();

/**
 * Check if request is rate limited
 * @param key Unique identifier (IP + endpoint)
 * @param maxRequests Maximum requests allowed in window
 * @param windowMs Time window in milliseconds (default: 15 minutes)
 * @returns true if request is allowed, false if rate limited
 */
export function isRateLimited(
  key: string,
  maxRequests = 100,
  windowMs = 15 * 60 * 1000,
): boolean {
  const now = Date.now();
  const entry = rateLimitStore.get(key);

  if (!entry || now > entry.resetAt) {
    // Create new entry or reset expired one
    rateLimitStore.set(key, {
      count: 1,
      resetAt: now + windowMs,
    });
    return false; // Allowed
  }

  if (entry.count >= maxRequests) {
    return true; // Rate limited
  }

  entry.count++;
  return false; // Allowed
}

/**
 * Extract client IP from request headers
 */
export function getClientIp(request: Request): string {
  const forwarded = request.headers.get('x-forwarded-for');
  if (forwarded) return forwarded.split(',')[0].trim();

  const realIp = request.headers.get('x-real-ip');
  if (realIp) return realIp;

  return 'unknown';
}

/**
 * Create rate limit key from IP and path
 */
export function createRateLimitKey(ip: string, path: string): string {
  return `${ip}:${path}`;
}

/**
 * Cleanup expired entries (run periodically)
 */
export function cleanupExpiredEntries() {
  const now = Date.now();
  for (const [key, entry] of rateLimitStore.entries()) {
    if (now > entry.resetAt) {
      rateLimitStore.delete(key);
    }
  }
}

// Cleanup every 5 minutes
if (typeof setInterval !== 'undefined') {
  setInterval(cleanupExpiredEntries, 5 * 60 * 1000);
}

/**
 * Rate limit check server function (for public APIs)
 */
export const checkRateLimit = createServerFn({ method: 'POST' })
  .inputValidator((data: { path: string; limit?: number; window?: number }) => {
    if (!data?.path || typeof data.path !== 'string') throw new Error('Invalid path');
    return data;
  })
  .handler(async ({ data, request }) => {
    const ip = getClientIp(request!);
    const key = createRateLimitKey(ip, data.path);
    const isLimited = isRateLimited(key, data.limit ?? 100, data.window ?? 15 * 60 * 1000);

    return {
      allowed: !isLimited,
      retryAfter: isLimited ? Math.ceil(Math.random() * 60) : undefined,
    };
  });
