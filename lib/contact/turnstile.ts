/**
 * Optional Cloudflare Turnstile verification (server side).
 *
 * Enabled only when both NEXT_PUBLIC_TURNSTILE_SITE_KEY (the widget, in the
 * browser) and TURNSTILE_SECRET_KEY (this check) are set. With either missing,
 * the contact route skips verification and behaves as it did before Turnstile.
 */

const SITEVERIFY_URL = "https://challenges.cloudflare.com/turnstile/v0/siteverify";

import { TURNSTILE_ACTION } from "./schema";

export { TURNSTILE_ACTION };

let warnedHalfConfigured = false;

export function turnstileEnabled() {
  const siteKey = Boolean(process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY);
  const secret = Boolean(process.env.TURNSTILE_SECRET_KEY);
  if (siteKey !== secret && !warnedHalfConfigured) {
    warnedHalfConfigured = true;
    console.warn(
      "[contact] Turnstile is disabled: set both NEXT_PUBLIC_TURNSTILE_SITE_KEY and TURNSTILE_SECRET_KEY to enable it.",
    );
  }
  return siteKey && secret;
}

/** Verifies a widget token with Cloudflare. Fails closed on any error. */
export async function verifyTurnstile(token: unknown, ip: string | null): Promise<boolean> {
  const secret = process.env.TURNSTILE_SECRET_KEY;
  // Cloudflare tokens are at most 2048 characters.
  if (!secret || typeof token !== "string" || !token || token.length > 2048) return false;

  const body = new URLSearchParams({ secret, response: token });
  if (ip) body.set("remoteip", ip);

  try {
    const response = await fetch(SITEVERIFY_URL, { method: "POST", body, signal: AbortSignal.timeout(10_000) });
    if (!response.ok) {
      console.error(`[contact] Turnstile siteverify responded with ${response.status}`);
      return false;
    }
    const data = (await response.json()) as { success?: boolean; action?: string; "error-codes"?: string[] };
    if (!data.success) {
      console.warn(`[contact] Turnstile rejected a token (${(data["error-codes"] ?? []).join(", ") || "no reason"})`);
      return false;
    }
    if (data.action && data.action !== TURNSTILE_ACTION) return false;
    return true;
  } catch (error) {
    const reason = error instanceof Error ? `${error.name}: ${error.message}` : "unknown error";
    console.error(`[contact] Turnstile verification failed (${reason})`);
    return false;
  }
}
