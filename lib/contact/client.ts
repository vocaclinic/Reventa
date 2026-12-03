import type { DeliveryMode } from "./delivery";
import type { ContactFormValues, FieldErrors } from "./schema";

export type SubmitResult =
  | { status: "success"; mode: DeliveryMode }
  | { status: "not_configured" }
  | { status: "validation"; errors: FieldErrors }
  | { status: "rate_limited" }
  | { status: "verification_failed" }
  | { status: "error" };

/**
 * Client-side submission abstraction. The form only talks to this function,
 * so the transport (API route, third-party form endpoint, CRM SDK) can change
 * without touching the UI.
 *
 * `turnstileToken` is sent only when the optional Turnstile widget produced one.
 */
export async function submitContactForm(values: ContactFormValues, turnstileToken?: string): Promise<SubmitResult> {
  try {
    const response = await fetch("/api/contact", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(turnstileToken ? { ...values, turnstileToken } : values),
    });
    const data = (await response.json().catch(() => ({}))) as {
      ok?: boolean;
      mode?: DeliveryMode;
      code?: string;
      errors?: FieldErrors;
    };

    if (response.ok && data.ok && data.mode) return { status: "success", mode: data.mode };
    if (data.code === "NOT_CONFIGURED") return { status: "not_configured" };
    if (data.code === "VALIDATION" && data.errors) return { status: "validation", errors: data.errors };
    if (data.code === "RATE_LIMITED" || response.status === 429) return { status: "rate_limited" };
    if (data.code === "VERIFICATION_FAILED") return { status: "verification_failed" };
    return { status: "error" };
  } catch {
    return { status: "error" };
  }
}
