# Threat model

**Method:** STRIDE (Spoofing, Tampering, Repudiation, Information disclosure, Denial of service, Elevation of privilege), applied to each part of the system.
**Last reviewed:** December 2026

## 1. What we are protecting

| Asset | Why it matters to a training institute |
|---|---|
| Website integrity | A defaced site, or one serving malware, damages trust with students and awarding bodies |
| Enquiry data (name, email, message) | Personal data under Sri Lanka's Personal Data Protection Act No. 9 of 2022 |
| Brand / domain reputation | Fake "ILT" emails are used for fee-payment scams |
| Availability | Enquiries are the admissions pipeline |
| Source code and pipeline | Whoever controls deployment controls the site |

## 2. System and trust boundaries

```mermaid
flowchart LR
  V[Visitor's browser] -- HTTPS --> CF[Cloudflare edge<br/>TLS, WAF, rate limiting]
  CF --> P[Static pages<br/>+ security headers]
  CF --> F[Pages Function<br/>/api/enquiry]
  F -. optional .-> KV[(KV: hashed rate-limit counters)]
  D[Developer] -- signed-in push --> GH[GitHub repo]
  GH -- security pipeline --> CI[Actions: tests, gitleaks,<br/>Semgrep, CodeQL, ZAP]
  GH -- deploy on main --> CF
```

Trust boundaries: **(1)** Internet → Cloudflare edge, **(2)** edge → function code, **(3)** developer → GitHub, **(4)** GitHub → Cloudflare deployment.

## 3. Threats and controls

| # | STRIDE | Threat | Control | Where |
|---|---|---|---|---|
| T1 | Tampering | Cross-site scripting (XSS) injects script into a page | Strict CSP (`script-src 'self'`, no inline); no `innerHTML`; tests block inline script | `_headers`, `form.js`, `test/site.test.mjs` |
| T2 | Tampering | Clickjacking: site framed by an attacker page | `frame-ancestors 'none'`, `X-Frame-Options: DENY` | `_headers` |
| T3 | Spoofing | Another site submits enquiries in the visitor's name (CSRF) | Origin check, JSON-only content type, `form-action 'self'` | `enquiry.js` |
| T4 | Spoofing | Phishing emails pretending to be from the institute | SPF, DKIM, DMARC `p=reject` (documented for the production domain) | `HOSTING-HARDENING.md` |
| T5 | Info disclosure | Traffic intercepted on public Wi-Fi | HTTPS only, HSTS, TLS 1.2+ at Cloudflare | `_headers`, Cloudflare |
| T6 | Info disclosure | Enquiry data leaked from storage or logs | Data minimisation: nothing stored, no personal data logged, `no-store` caching | `enquiry.js` |
| T7 | Info disclosure | Error messages reveal internals | Generic errors, no stack traces (tested) | `enquiry.test.mjs` |
| T8 | Tampering | Email header injection via form fields | Reject line breaks and control characters in single-line fields | `validate.js` |
| T9 | Denial of service | Spam bots flood the form | Honeypot, minimum fill time, per-IP rate limit (KV) + Cloudflare WAF rate rule | `validate.js`, `enquiry.js` |
| T10 | Denial of service | Volumetric DDoS | Cloudflare's always-on DDoS protection; static site has no origin server to overwhelm | Cloudflare |
| T11 | Elevation | Leaked API key or token in the repo | gitleaks on full history; no secrets needed by the site | `security.yml` |
| T12 | Elevation | Compromised third-party code (supply chain) | Zero runtime dependencies; Actions pinned to commit SHAs; Dependabot | `package.json`, `security.yml` |
| T13 | Elevation | Malicious change merged to `main` | Branch protection: pull request + passing checks required | `HOSTING-HARDENING.md` |
| T14 | Repudiation | No record of who changed what | Git history, required reviews, Cloudflare deployment log | GitHub / Cloudflare |
| T15 | Tampering | Mass-assignment: extra fields smuggled into the request | Allow-list: only 4 known fields kept (tested) | `validate.js` |

## 4. Residual risks (accepted, with reasons)

- **Rate limit without KV is best-effort.** Mitigated by the Cloudflare WAF rate-limiting rule. Accepted for a demo.
- **No CAPTCHA.** The honeypot and timing checks stop simple bots. Cloudflare Turnstile is the next step if spam appears, and it would need a CSP change (`challenges.cloudflare.com`).
- **Free `pages.dev` subdomain.** DNSSEC, CAA and email authentication can't be applied to a domain we don't own, so they're documented as production configuration, not live.
- **Single maintainer.** Required reviews would mean a second person in a real team. Here, the required status checks act as the gate.

## 5. When to review this model

Whenever a feature, third-party service or data type is added; after any incident; and at least every 6 months.
