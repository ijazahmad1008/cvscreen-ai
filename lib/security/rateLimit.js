/** Per-process throttling for a single-node deployment. Use Redis for multi-instance production. */
const buckets = new Map();

function clientKey(request) {
  const h = request.headers;
  const ip = h.get('x-forwarded-for')?.split(',')[0]?.trim() || h.get('x-real-ip') || h.get('cf-connecting-ip');
  if (ip) return ip;
  // No proxy header (e.g. local run): separate clients by user-agent instead of sharing one global bucket.
  return `ua:${(h.get('user-agent') || 'unknown').slice(0, 120)}`;
}

export function rateLimit(request, key, { limit = 10, windowMs = 60_000 } = {}) {
  const bucketKey = `${key}:${clientKey(request)}`;
  const now = Date.now();
  let bucket = buckets.get(bucketKey);
  if (!bucket || now >= bucket.resetAt) bucket = { count: 0, resetAt: now + windowMs };
  bucket.count += 1;
  buckets.set(bucketKey, bucket);
  if (buckets.size > 5000) for (const [k, value] of buckets) if (now >= value.resetAt) buckets.delete(k);
  return { allowed: bucket.count <= limit, retryAfter: Math.max(1, Math.ceil((bucket.resetAt - now) / 1000)) };
}
