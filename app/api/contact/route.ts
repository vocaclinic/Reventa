import { configuredDeliveryMode, deliverLead } from "@/lib/contact/delivery";
import { checkRateLimit, clientIp } from "@/lib/contact/rate-limit";
import { normalizeContact, validateContact } from "@/lib/contact/schema";
import { turnstileEnabled, verifyTurnstile } from "@/lib/contact/turnstile";

// Nodemailer needs Node.js APIs (TCP sockets), so this route must not run on the Edge runtime.
export const runtime = "nodejs";

/** Largest request body accepted, in bytes. A full form is well under this. */
const MAX_BODY_BYTES = 20 * 1024;

function fail(code: string, status: number, headers?: HeadersInit) {
  return Response.json({ ok: false, code }, { status, headers });
}

/** Reads the body as UTF-8 text, giving up as soon as it exceeds `maxBytes`. */
async function readBody(request: Request, maxBytes: number): Promise<string | null> {
  if (!request.body) return "";
  const reader = request.body.getReader();
  const chunks: Uint8Array[] = [];
  let size = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.byteLength;
    if (size > maxBytes) {
      await reader.cancel().catch(() => {});
      return null;
    }
    chunks.push(value);
  }
  const bytes = new Uint8Array(size);
  let offset = 0;
  for (const chunk of chunks) {
    bytes.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return new TextDecoder().decode(bytes);
}

export async function POST(request: Request) {
  const { headers } = request;

  // Cross-site requests: browsers always send Origin on POST, so a mismatch means another site.
  const origin = headers.get("origin");
  if (origin) {
    let originHost: string | null = null;
    try {
      originHost = new URL(origin).host;
    } catch {}
    if (!originHost || originHost !== headers.get("host")?.toLowerCase()) return fail("FORBIDDEN", 403);
  }

  const contentType = headers.get("content-type")?.split(";")[0].trim().toLowerCase();
  if (contentType !== "application/json") return fail("UNSUPPORTED_MEDIA_TYPE", 415);

  const declaredLength = Number(headers.get("content-length"));
  if (declaredLength > MAX_BODY_BYTES) return fail("PAYLOAD_TOO_LARGE", 413);

  const ip = clientIp(headers);
  const limit = checkRateLimit(ip);
  if (!limit.ok) return fail("RATE_LIMITED", 429, { "Retry-After": String(limit.retryAfterSeconds) });

  // Cap the bytes actually read too: Content-Length can be missing (chunked) or wrong.
  const text = await readBody(request, MAX_BODY_BYTES).catch(() => null);
  if (text === null) return fail("PAYLOAD_TOO_LARGE", 413);

  let body: unknown;
  try {
    body = JSON.parse(text);
  } catch {
    return fail("INVALID_REQUEST", 400);
  }

  const values = normalizeContact(body);

  // Honeypot filled: answer exactly as a delivered submission would, but deliver nothing,
  // so bots (and over-eager autofill) can't tell they were filtered out.
  if (values.website) {
    const mode = configuredDeliveryMode();
    return mode ? Response.json({ ok: true, mode }, { status: 200 }) : fail("NOT_CONFIGURED", 503);
  }

  const errors = validateContact(values);
  if (Object.keys(errors).length > 0) {
    return Response.json({ ok: false, code: "VALIDATION", errors }, { status: 422 });
  }

  if (turnstileEnabled()) {
    const token = typeof body === "object" && body !== null ? (body as { turnstileToken?: unknown }).turnstileToken : null;
    if (!(await verifyTurnstile(token, ip))) return fail("VERIFICATION_FAILED", 400);
  }

  const { website: _honeypot, ...fields } = values;
  const result = await deliverLead({
    ...fields,
    submittedAt: new Date().toISOString(),
    source: headers.get("referer") ?? "website",
  });

  if (!result.ok) {
    return Response.json(result, { status: result.code === "NOT_CONFIGURED" ? 503 : 502 });
  }
  return Response.json(result, { status: 200 });
}
