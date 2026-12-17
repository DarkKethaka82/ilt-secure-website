// HTTP-level tests of the Pages Function, using the standard Request/Response objects.
import { test } from "node:test";
import assert from "node:assert/strict";
import { onRequestPost, onRequest } from "../functions/api/enquiry.js";

const URL_ = "https://ilt.example/api/enquiry";
const body = () => JSON.stringify({ name: "Test Student", email: "s@example.com", programme: "ai",
  message: "Hello there", consent: "yes", website: "", started: String(Date.now() - 10_000) });
const post = (opts = {}) => new Request(URL_, { method: "POST",
  headers: { "Content-Type": "application/json", Origin: "https://ilt.example", ...opts.headers }, body: opts.body ?? body() });

test("valid enquiry returns 200 with no-store caching", async () => {
  const r = await onRequestPost({ request: post(), env: {} });
  assert.equal(r.status, 200);
  assert.equal(r.headers.get("Cache-Control"), "no-store");
});

test("cross-origin POST is blocked (CSRF)", async () => {
  const r = await onRequestPost({ request: post({ headers: { Origin: "https://evil.example" } }), env: {} });
  assert.equal(r.status, 403);
});

test("wrong content type is rejected", async () => {
  const r = await onRequestPost({ request: post({ headers: { "Content-Type": "text/plain" } }), env: {} });
  assert.equal(r.status, 415);
});

test("malformed JSON is rejected without a stack trace", async () => {
  const r = await onRequestPost({ request: post({ body: "{oops" }), env: {} });
  assert.equal(r.status, 400);
  assert.doesNotMatch(await r.text(), /SyntaxError|at /);
});

test("oversized body is rejected", async () => {
  const r = await onRequestPost({ request: post({ body: "x".repeat(9000) }), env: {} });
  assert.equal(r.status, 413);
});

test("rate limit kicks in after 5 requests when KV is bound", async () => {
  const store = new Map();
  const env = { RATE_LIMIT: { get: async (k) => store.get(k), put: async (k, v) => store.set(k, v) } };
  const req = () => post({ headers: { "CF-Connecting-IP": "203.0.113.7" } });
  for (let i = 0; i < 5; i++) assert.equal((await onRequestPost({ request: req(), env })).status, 200);
  assert.equal((await onRequestPost({ request: req(), env })).status, 429);
  assert.ok([...store.keys()].every((k) => !k.includes("203.0.113.7")), "raw IP must not be stored");
});

test("non-POST methods get 405", async () => {
  assert.equal((await onRequest()).status, 405);
});
