// Cloudflare Pages Function: POST /api/enquiry
// Defence in depth: method + content-type + size + origin checks, rate limit, server-side validation.
// Data minimisation: in this demo the validated enquiry is DISCARDED. Nothing is stored or emailed,
// and no personal data is written to logs.
import { validateEnquiry } from "../_lib/validate.js";

const MAX_BODY = 8 * 1024;          // 8 KB is plenty for this form
const RATE_LIMIT = 5;               // requests…
const RATE_WINDOW_S = 600;          // …per 10 minutes per IP

const json = (status, body) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" },
  });

// Optional KV-based rate limit. If no KV namespace is bound, Cloudflare WAF rate limiting
// (docs/HOSTING-HARDENING.md) is the control. An in-memory counter would be unreliable at the edge.
async function rateLimited(env, ip) {
  if (!env.RATE_LIMIT || !ip) return false;
  const key = `rl:${await hash(ip)}`; // store a hash, not the raw IP
  const count = Number((await env.RATE_LIMIT.get(key)) || 0) + 1;
  await env.RATE_LIMIT.put(key, String(count), { expirationTtl: RATE_WINDOW_S });
  return count > RATE_LIMIT;
}

async function hash(s) {
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s));
  return [...new Uint8Array(buf)].slice(0, 12).map((b) => b.toString(16).padStart(2, "0")).join("");
}

export async function onRequestPost({ request, env }) {
  // Same-origin only: blocks other websites from posting to this endpoint (CSRF).
  const origin = request.headers.get("Origin");
  if (origin && origin !== new URL(request.url).origin) return json(403, { message: "Forbidden." });

  if (!(request.headers.get("Content-Type") || "").startsWith("application/json")) {
    return json(415, { message: "Unsupported content type." });
  }
  const length = Number(request.headers.get("Content-Length") || 0);
  if (length > MAX_BODY) return json(413, { message: "Request too large." });

  if (await rateLimited(env, request.headers.get("CF-Connecting-IP"))) {
    return json(429, { message: "Too many enquiries. Please try again later." });
  }

  let body;
  try {
    const text = await request.text();
    if (text.length > MAX_BODY) return json(413, { message: "Request too large." });
    body = JSON.parse(text);
  } catch {
    return json(400, { message: "Invalid request." });
  }

  const result = validateEnquiry(body);
  if (!result.ok) {
    // Log the outcome only; never the submitted content.
    console.log(JSON.stringify({ event: "enquiry_rejected", bot: !!result.bot, errors: result.errors.length }));
    return json(result.bot ? 400 : 422, { message: result.errors.join(" ") });
  }

  console.log(JSON.stringify({ event: "enquiry_accepted", programme: result.data.programme }));
  return json(200, { message: "Thank you. Your enquiry passed validation. (Demo: it was not stored or sent.)" });
}

// Anything other than POST gets 405.
export async function onRequest() {
  return json(405, { message: "Method not allowed." });
}
