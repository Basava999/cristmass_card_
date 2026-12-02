import crypto from "node:crypto";

const PROFANE_WORDS = [
  "fuck", "shit", "bitch", "asshole", "bastard", "dick", "cunt", "whore", "slut",
  "chutiya", "madarchod", "behenchod", "bhosdike", "randi", "harami",
];

export function containsProfanity(text: string): boolean {
  const lower = text.toLowerCase();
  return PROFANE_WORDS.some((w) => new RegExp(`\\b${w}\\b`, "i").test(lower));
}

export function cleanPlainText(text: string, maxLen = 500): string {
  return text
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, "")
    .replace(/<[^>]*>/g, "")
    .trim()
    .slice(0, maxLen);
}

/**
 * Allows only harmless rich-text formatting tags (b, strong, i, em, u, br, mark)
 * and strips scripts, event handlers, styles, and unknown tags.
 */
export function sanitizeRichMessageHtml(raw: string): { html: string; plain: string } {
  const normalized = raw
    .replace(/<script[\s\S]*?>[\s\S]*?<\/script>/gi, "")
    .replace(/<style[\s\S]*?>[\s\S]*?<\/style>/gi, "")
    .replace(/\son\w+\s*=\s*("[^"]*"|'[^']*'|[^\s>]+)/gi, "")
    .replace(/javascript:/gi, "");

  const safeHtml = normalized
    .replace(/<(?!\/?(?:b|strong|i|em|u|br|mark|p)\b)[^>]+>/gi, "")
    .replace(/<(b|strong|i|em|u|mark|p)\s+[^>]*>/gi, "<$1>")
    .replace(/<br\s*\/?>/gi, "<br/>")
    .trim()
    .slice(0, 1800);

  const plain = safeHtml
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<\/p>/gi, "\n")
    .replace(/<[^>]+>/g, "")
    .trim()
    .slice(0, 700);

  return { html: safeHtml || cleanPlainText(plain, 700), plain };
}

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(12).toString("hex");
  const digest = crypto.scryptSync(password, salt, 32).toString("hex");
  return `${salt}:${digest}`;
}

export function verifyPassword(password: string, stored: string): boolean {
  const parts = stored.split(":");
  if (parts.length !== 2) return false;
  const [salt, hex] = parts;
  const actual = crypto.scryptSync(password, salt, 32);
  const expected = Buffer.from(hex, "hex");
  if (actual.length !== expected.length) return false;
  return crypto.timingSafeEqual(actual, expected);
}

// Simple sliding-window in-memory rate limiter for public API routes
const buckets = new Map<string, number[]>();

export function checkRateLimit(key: string, maxRequests = 20, windowMs = 60_000): boolean {
  const now = Date.now();
  const list = (buckets.get(key) || []).filter((ts) => now - ts < windowMs);
  if (list.length >= maxRequests) {
    buckets.set(key, list);
    return false;
  }
  list.push(now);
  buckets.set(key, list);
  return true;
}

export function getClientIp(headers: Headers): string {
  return headers.get("x-forwarded-for")?.split(",")[0]?.trim() || headers.get("x-real-ip") || "127.0.0.1";
}
