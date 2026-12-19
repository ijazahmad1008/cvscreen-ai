/**
 * Centralized Pakistan Standard Time (Asia/Karachi, UTC+5) date & time helpers.
 * Explicit timeZone formatting keeps SSR, Vercel serverless APIs (UTC), and client
 * browsers 100% consistent without hydration mismatches or 5-hour UTC drift.
 */

export const APP_TIMEZONE = 'Asia/Karachi';

function toValidDate(value) {
  if (!value) return null;
  const d = value instanceof Date ? value : new Date(value);
  return Number.isNaN(d.getTime()) ? null : d;
}

/** Returns 'YYYY-MM-DD' in Pakistan Standard Time (Asia/Karachi). */
export function getPktDateKey(value = new Date()) {
  const d = toValidDate(value);
  if (!d) return '';
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: APP_TIMEZONE,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(d);
}

/** Returns 4-digit year number in Pakistan Standard Time (Asia/Karachi). */
export function getPktYear(value = new Date()) {
  const key = getPktDateKey(value);
  return key ? Number(key.slice(0, 4)) : new Date().getUTCFullYear();
}

/** Formats 'YYYY-MM-DD' key cleanly as e.g. 'Dec 18'. */
export function formatPktAxisDate(isoDateKey) {
  if (!isoDateKey || !/^\d{4}-\d{2}-\d{2}$/.test(isoDateKey)) return String(isoDateKey || '');
  const d = new Date(`${isoDateKey}T12:00:00+05:00`);
  return new Intl.DateTimeFormat('en-US', {
    timeZone: APP_TIMEZONE,
    month: 'short',
    day: 'numeric',
  }).format(d);
}

/**
 * Returns deterministic PKT day boundaries (epoch ms) covering today and the prior 7/14-day windows.
 * Uses explicit UTC+05:00 arithmetic so SSR and client match identically.
 */
export function getPktWindowBounds(nowMs = Date.now()) {
  const todayKey = getPktDateKey(nowMs);
  const todayStartMs = new Date(`${todayKey}T00:00:00+05:00`).getTime();
  const endNowMs = todayStartMs + 86400000 - 1;
  const start7Ms = todayStartMs - 6 * 86400000;
  const prevStartMs = start7Ms - 7 * 86400000;
  const prevEndMs = start7Ms - 1;
  return { todayKey, todayStartMs, endNowMs, start7Ms, prevStartMs, prevEndMs };
}

/** Formats date cleanly in Pakistan Time: e.g. 'Dec 18, 2026'. */
export function formatPktDate(value, fallback = 'Not set') {
  const d = toValidDate(value);
  if (!d) return value ? String(value) : fallback;
  return new Intl.DateTimeFormat('en-US', {
    timeZone: APP_TIMEZONE,
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  }).format(d);
}

/** Formats compact date + time in Pakistan Time: e.g. 'Dec 18, 12:38 PM PKT'. */
export function formatPktShortDateTime(value, fallback = 'Not set') {
  const d = toValidDate(value);
  if (!d) return value ? String(value) : fallback;
  const formatted = new Intl.DateTimeFormat('en-US', {
    timeZone: APP_TIMEZONE,
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  }).format(d);
  return `${formatted} PKT`;
}

/** Formats full date + time in Pakistan Time: e.g. 'Dec 18, 2026, 12:38 PM PKT'. */
export function formatPktDateTime(value, fallback = 'Not set') {
  const d = toValidDate(value);
  if (!d) return value ? String(value) : fallback;
  const formatted = new Intl.DateTimeFormat('en-US', {
    timeZone: APP_TIMEZONE,
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  }).format(d);
  return `${formatted} PKT`;
}

/** Calculates days remaining until a YYYY-MM-DD deadline ending at 23:59:59 PKT (+05:00). */
export function getPktDeadlineDiffDays(deadline, nowMs = Date.now()) {
  if (!deadline) return null;
  const target = new Date(`${String(deadline).trim()}T23:59:59+05:00`);
  if (Number.isNaN(target.getTime())) return null;
  return Math.ceil((target.getTime() - nowMs) / 86400000);
}
