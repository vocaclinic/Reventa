/**
 * Best-effort, in-memory sliding-window rate limiter for the contact route.
 *
 * State lives in this server instance's memory only: it resets on restart and
 * is not shared between serverless instances or regions, so a determined sender
 * can exceed it. It exists to blunt accidental resubmits and simple scripts.
 * The optional Turnstile check in `./turnstile.ts` is the real bot defence.
 */

const WINDOW_MS = 10 * 60 * 1000;
/** Accepted submissions per client IP per window. */
const PER_IP_LIMIT = 5;
/** Accepted submissions across all clients per window, per instance. */
const GLOBAL_LIMIT = 30;
/** Hard ceiling on tracked IPs, in case pruning ever falls behind. */
const MAX_TRACKED_IPS = 1000;

const hitsByIp = new Map<string, number[]>();
let globalHits: number[] = [];
let lastPrune = 0;

export type RateLimitResult = { ok: true } | { ok: false; retryAfterSeconds: number };

/**
 * The client's IP: first hop of x-forwarded-for, then x-real-ip. These headers
 * are trustworthy only behind a proxy that sets them (Vercel and most hosts do);
 * on a bare server a client can spoof them. Returns null when neither is present.
 */
export function clientIp(headers: Headers): string | null {
  const forwarded = headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  const ip = forwarded || headers.get("x-real-ip")?.trim();
  return ip ? ip.slice(0, 64) : null;
}

function secondsUntil(oldestHit: number, now: number) {
  return Math.max(1, Math.ceil((oldestHit + WINDOW_MS - now) / 1000));
}

/** Drops timestamps and IPs that have left the window so memory stays bounded. */
function prune(now: number) {
  const cutoff = now - WINDOW_MS;
  globalHits = globalHits.filter((t) => t > cutoff);
  if (now - lastPrune < 60_000 && hitsByIp.size < MAX_TRACKED_IPS) return;
  lastPrune = now;
  for (const [ip, hits] of hitsByIp) {
    if (hits[hits.length - 1] <= cutoff) hitsByIp.delete(ip);
  }
  // Maps iterate in insertion order, so this evicts the oldest-tracked IPs first.
  for (const ip of hitsByIp.keys()) {
    if (hitsByIp.size < MAX_TRACKED_IPS) break;
    hitsByIp.delete(ip);
  }
}

/** Records a submission for `ip` if it is within both limits. */
export function checkRateLimit(ip: string | null, now = Date.now()): RateLimitResult {
  prune(now);
  if (globalHits.length >= GLOBAL_LIMIT) return { ok: false, retryAfterSeconds: secondsUntil(globalHits[0], now) };

  // Requests without an IP header (e.g. local development) share one bucket.
  const key = ip ?? "unknown";
  const cutoff = now - WINDOW_MS;
  const recent = (hitsByIp.get(key) ?? []).filter((t) => t > cutoff);
  if (recent.length >= PER_IP_LIMIT) {
    hitsByIp.set(key, recent);
    return { ok: false, retryAfterSeconds: secondsUntil(recent[0], now) };
  }

  recent.push(now);
  hitsByIp.set(key, recent);
  globalHits.push(now);
  return { ok: true };
}
