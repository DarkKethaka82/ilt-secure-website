# Security controls explained

Each control, what it stops, and how it is verified.

## Browser security headers (`site/_headers`)

| Header | Value | What it stops |
|---|---|---|
| `Content-Security-Policy` | `default-src 'none'` plus explicit `'self'` allowances | Injected scripts, styles, frames and data exfiltration. The browser refuses anything not on the list |
| `frame-ancestors 'none'` (in CSP) + `X-Frame-Options: DENY` | | Clickjacking (the old header covers old browsers) |
| `base-uri 'none'` / `form-action 'self'` | | Hijacking relative links; forms posting to an attacker's server |
| `upgrade-insecure-requests` | | Accidental `http://` resources |
| `Strict-Transport-Security` | 1 year, subdomains | SSL-stripping downgrade attacks: the browser remembers "HTTPS only" |
| `X-Content-Type-Options` | `nosniff` | The browser guessing that an uploaded text file is a script |
| `Referrer-Policy` | `strict-origin-when-cross-origin` | Leaking full URLs (which may contain data) to other sites |
| `Permissions-Policy` | camera, microphone, geolocation, payment… all off | A compromised script using powerful browser features |
| `Cross-Origin-Opener-` / `-Resource-` / `-Embedder-Policy` | `same-origin` / `require-corp` | Cross-window attacks (e.g. Spectre-style leaks, tab-nabbing) |

**Why no `'unsafe-inline'`:** it would let any injected `<script>` run, which defeats the CSP. All JavaScript and CSS live in files under `/assets/`, and `test/site.test.mjs` fails the build if an inline script, style or `onclick=` appears.

## Enquiry API (`functions/api/enquiry.js`)

The order of checks is deliberate, cheapest first:

1. **Origin check:** reject posts from other websites (CSRF).
2. **Content-Type must be JSON:** plain HTML forms from other sites can't send JSON without CORS, which adds a second CSRF barrier.
3. **Size limit (8 KB):** stops memory-exhaustion payloads.
4. **Rate limit:** 5 per 10 minutes per IP. The IP is **hashed** before storage, so no raw IPs are kept.
5. **Parse safely:** malformed JSON gets a generic 400, never a stack trace.
6. **Validate (allow-list):** `functions/_lib/validate.js`. Only 4 known fields survive. Length limits, email format, programme from a fixed list, consent required, no control characters or line breaks.
7. **Bot checks:** hidden honeypot field, minimum 3-second fill time, maximum 2-hour page age.
8. **Minimise:** the demo discards the data. Logs record only the outcome (`accepted` / `rejected`), never what the person typed.

## Pipeline gates (`.github/workflows/security.yml`)

| Gate | Tool | Category | Fails the build when |
|---|---|---|---|
| Policy tests | Node test runner | Unit/policy | A header is missing, the CSP is weakened, inline code appears, or validation regresses (20 tests) |
| Secret scanning | gitleaks | Secrets | A key/token/password pattern is found **anywhere in git history** |
| SAST | Semgrep (JS, secrets, Actions rulesets) | Static analysis | Insecure code patterns |
| SAST | CodeQL `security-extended` | Static analysis | Data-flow vulnerabilities (results in GitHub's Security tab) |
| Dependency review | GitHub | SCA | A pull request adds a dependency with a known vulnerability (moderate+) |
| DAST | OWASP ZAP baseline | Dynamic | The running site shows any passive-scan warning (missing headers, cookie flags, info leaks…). Each accepted finding is suppressed in `.zap/rules.tsv` with a written reason |

**Supply-chain hardening of the pipeline itself:**
- Every Action is pinned to a **full commit SHA**, not a tag. Tags can be moved by an attacker who compromises the Action's repo (as in the 2025 `tj-actions/changed-files` incident).
- `permissions: contents: read` by default. Only CodeQL gets `security-events: write`.
- `persist-credentials: false`, so the GitHub token isn't left on disk for later steps.
- Weekly scheduled run, because new vulnerabilities are disclosed even when code doesn't change.
- Dependabot keeps the pinned SHAs up to date.
