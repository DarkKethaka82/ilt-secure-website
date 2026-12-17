// Pure validation logic for the enquiry form. Kept separate from the HTTP handler
// so it can be unit-tested without Cloudflare (see test/validate.test.mjs).

export const PROGRAMMES = new Set(["cth", "btec", "english", "ai"]);
export const MIN_FILL_MS = 3000; // humans take longer than 3 seconds to fill the form
export const MAX_AGE_MS = 2 * 60 * 60 * 1000;

const EMAIL = /^[^\s@<>()[\]\\,;:"]{1,64}@[A-Za-z0-9](?:[A-Za-z0-9-]{0,61}[A-Za-z0-9])?(?:\.[A-Za-z0-9](?:[A-Za-z0-9-]{0,61}[A-Za-z0-9])?)+$/;
const CONTROL = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/;

const clean = (v) => (typeof v === "string" ? v.trim() : "");

/**
 * Validate an enquiry. Returns { ok: true, data } or { ok: false, bot?, errors }.
 * Allow-list approach: only known fields are kept; anything else is dropped.
 */
export function validateEnquiry(input, now = Date.now()) {
  if (!input || typeof input !== "object" || Array.isArray(input)) {
    return { ok: false, errors: ["Invalid request."] };
  }

  // Bot signals: honeypot filled, or the form was submitted impossibly fast / from a stale page.
  const started = Number(input.started);
  if (clean(input.website) !== "") return { ok: false, bot: true, errors: ["Rejected."] };
  if (!Number.isFinite(started) || now - started < MIN_FILL_MS || now - started > MAX_AGE_MS) {
    return { ok: false, bot: true, errors: ["Please reload the page and try again."] };
  }

  const data = {
    name: clean(input.name),
    email: clean(input.email).toLowerCase(),
    programme: clean(input.programme),
    message: clean(input.message),
  };
  const errors = [];
  if (data.name.length < 2 || data.name.length > 80) errors.push("Name must be 2-80 characters.");
  if (data.email.length > 254 || !EMAIL.test(data.email)) errors.push("Enter a valid email address.");
  if (!PROGRAMMES.has(data.programme)) errors.push("Choose a programme from the list.");
  if (data.message.length < 5 || data.message.length > 1000) errors.push("Message must be 5-1000 characters.");
  if (input.consent !== "yes") errors.push("Consent is required.");
  for (const [k, v] of Object.entries(data)) {
    if (CONTROL.test(v)) errors.push(`Field "${k}" contains invalid characters.`);
  }
  // Single-line fields must not contain line breaks (email header injection).
  if (/[\r\n]/.test(data.name) || /[\r\n]/.test(data.email)) errors.push("Name and email must be on one line.");
  if ((data.message.match(/https?:\/\//gi) || []).length > 2) errors.push("Too many links in the message.");

  return errors.length ? { ok: false, errors } : { ok: true, data };
}
