import { test } from "node:test";
import assert from "node:assert/strict";
import { validateEnquiry } from "../functions/_lib/validate.js";

const NOW = 1_800_000_000_000;
const good = () => ({ name: "Test Student", email: "student@example.com", programme: "btec",
  message: "Please send me details.", consent: "yes", website: "", started: String(NOW - 10_000) });

test("accepts a valid enquiry and keeps only allow-listed fields", () => {
  const r = validateEnquiry({ ...good(), isAdmin: true }, NOW);
  assert.equal(r.ok, true);
  assert.deepEqual(Object.keys(r.data).sort(), ["email", "message", "name", "programme"]);
});

test("rejects bots that fill the honeypot", () => {
  const r = validateEnquiry({ ...good(), website: "http://spam.example" }, NOW);
  assert.equal(r.ok, false); assert.equal(r.bot, true);
});

test("rejects forms submitted too fast or with no timestamp", () => {
  assert.equal(validateEnquiry({ ...good(), started: String(NOW - 500) }, NOW).bot, true);
  assert.equal(validateEnquiry({ ...good(), started: undefined }, NOW).bot, true);
});

test("rejects bad email, unknown programme and missing consent", () => {
  const r = validateEnquiry({ ...good(), email: "not-an-email", programme: "<script>", consent: undefined }, NOW);
  assert.equal(r.ok, false);
  assert.equal(r.errors.length, 3);
});

test("rejects email header injection (line breaks) and control characters", () => {
  assert.equal(validateEnquiry({ ...good(), name: "Eve\r\nBcc: victim@example.com" }, NOW).ok, false);
  assert.equal(validateEnquiry({ ...good(), email: "a@example.com\r\nBcc: x@example.com" }, NOW).ok, false);
  assert.equal(validateEnquiry({ ...good(), message: "hi\u0000there" }, NOW).ok, false);
});

test("rejects oversized and link-stuffed messages", () => {
  assert.equal(validateEnquiry({ ...good(), message: "x".repeat(1001) }, NOW).ok, false);
  assert.equal(validateEnquiry({ ...good(), message: "http://a http://b http://c" }, NOW).ok, false);
});

test("rejects non-object input", () => {
  for (const bad of [null, "str", 42, []]) assert.equal(validateEnquiry(bad, NOW).ok, false);
});
