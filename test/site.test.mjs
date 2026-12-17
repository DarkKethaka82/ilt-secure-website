// Policy tests: the build must keep the security guarantees the docs claim.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";

const headers = readFileSync("dist/_headers", "utf8");
const html = readdirSync("dist").filter((f) => f.endsWith(".html")).map((f) => [f, readFileSync(join("dist", f), "utf8")]);

test("required security headers are present", () => {
  for (const h of ["Content-Security-Policy", "Strict-Transport-Security", "X-Content-Type-Options: nosniff",
    "X-Frame-Options: DENY", "Referrer-Policy", "Permissions-Policy", "Cross-Origin-Opener-Policy", "Cross-Origin-Embedder-Policy"]) {
    assert.ok(headers.includes(h), `missing ${h}`);
  }
});

test("CSP is strict: no unsafe-inline, unsafe-eval or wildcards", () => {
  const csp = headers.match(/Content-Security-Policy: (.+)/)[1];
  assert.doesNotMatch(csp, /unsafe-inline|unsafe-eval|\*/);
  for (const d of ["default-src 'none'", "frame-ancestors 'none'", "base-uri 'none'", "form-action 'self'"]) {
    assert.ok(csp.includes(d), `CSP missing ${d}`);
  }
});

test("HTML has no inline scripts, inline styles or inline event handlers (CSP-compatible)", () => {
  for (const [f, src] of html) {
    assert.doesNotMatch(src, /<script(?![^>]*\bsrc=)[^>]*>/i, `${f}: inline <script>`);
    assert.doesNotMatch(src, /<style/i, `${f}: inline <style>`);
    assert.doesNotMatch(src, /\sstyle=/i, `${f}: style attribute`);
    assert.doesNotMatch(src, /\son[a-z]+=/i, `${f}: inline event handler`);
  }
});

test("no third-party resources are loaded", () => {
  for (const [f, src] of html) assert.doesNotMatch(src, /(src|href)="https?:\/\/(?!github\.com)/i, `${f}: external resource`);
});

test("all brand placeholders were replaced", () => {
  for (const [f, src] of html) assert.doesNotMatch(src, /\{\{\w+\}\}/, `${f}: unreplaced placeholder`);
});

test("security.txt is present and not expired", () => {
  const txt = readFileSync("dist/.well-known/security.txt", "utf8");
  const exp = new Date(txt.match(/Expires: (.+)/)[1]);
  assert.ok(exp > new Date(), "security.txt expired");
});
