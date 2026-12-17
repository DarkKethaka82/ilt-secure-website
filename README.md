# ILT Secure Website: secure-by-design web hosting and DevSecOps

[![security](https://github.com/DarkKethaka82/ilt-secure-website/actions/workflows/security.yml/badge.svg)](https://github.com/DarkKethaka82/ilt-secure-website/actions/workflows/security.yml)

A website for the **Institute of Leadership and Technology (ILT)**, a training institute in Colombo, Sri Lanka, where I am Head of IT Programs. It was built to show how an education provider's public site should be designed, deployed and operated securely.

> Portfolio build, published with ILT's permission. It is **not** ILT's official website and holds no real student or staff data.

**Live site:** _added after first deployment_ · **Author:** Damith Kethaka

---

## At a glance

| Area | What's here |
|---|---|
| **Threat modelling** | STRIDE analysis, 15 threats each mapped to a control and a test → [THREAT-MODEL.md](docs/THREAT-MODEL.md) |
| **Application security** | Strict CSP (no `unsafe-inline`), full security-header set, hardened enquiry API with CSRF protection, allow-list validation, rate limiting and bot detection → [SECURITY-CONTROLS.md](docs/SECURITY-CONTROLS.md) |
| **Privacy** | Data minimisation in line with Sri Lanka's PDPA: no enquiry data stored, no personal data in logs, hashed IPs |
| **DevSecOps** | Every push runs policy tests, **gitleaks**, **Semgrep**, **CodeQL**, dependency review and an **OWASP ZAP** dynamic scan. Actions are SHA-pinned with least-privilege tokens |
| **Cloud hosting** | Cloudflare Pages (serverless, nothing to patch), WAF and rate-limit rules, DNSSEC/CAA, SPF/DKIM/DMARC email anti-spoofing → [HOSTING-HARDENING.md](docs/HOSTING-HARDENING.md) |
| **Operations** | NIST-based incident runbook with playbooks for defacement, leaked secrets, phishing and form abuse → [INCIDENT-RUNBOOK.md](docs/INCIDENT-RUNBOOK.md) |
| **Evidence** | Scan reports and grades → [evidence/](evidence/) |

## Architecture

```mermaid
flowchart LR
  V[Visitor] -- HTTPS --> CF[Cloudflare edge<br/>TLS · WAF · DDoS · rate limit]
  CF --> S[Static pages<br/>+ security headers]
  CF --> F[Pages Function<br/>POST /api/enquiry]
  Dev[Pull request] --> CI{Security gates<br/>tests · gitleaks · Semgrep<br/>CodeQL · ZAP}
  CI -- all pass --> M[main] -- auto deploy --> CF
```

## Design decisions

- **Static site + edge function instead of a CMS or PHP host.** It removes server patching and the whole class of attacks that comes with it. (Contrast: my [hosting operations case study](https://github.com/DarkKethaka82/hosting-operations-case-study) on containing an outdated PHP runtime.)
- **Zero runtime dependencies.** The build script is about 30 lines of Node with no npm packages, which means a minimal supply-chain attack surface.
- **Security claims are tested.** 20 automated tests fail the build if a header is removed, the CSP is weakened, inline code is added or validation regresses.
- **Residual risks are written down**, not hidden. See section 4 of the threat model.

## Run it locally

```bash
npm test          # build + 20 security/policy tests
npm run serve     # http://localhost:8788 with production headers
```

Requires Node 20 or later. No `npm install` needed.

## Repository layout

```
site/                 pages, CSS/JS (no inline code), _headers, security.txt
functions/            Cloudflare Pages Function + validation library
test/                 policy, validation and API tests
.github/workflows/    security pipeline
docs/                 threat model, controls, hosting, incident runbook
evidence/             scan results
brand.json            all organisation branding (see docs/REBRAND.md)
```

## How this was built

I designed this project and directed its build with an AI coding assistant. I reviewed every control and can explain each one, and the automated tests and scans verify the behaviour.

## Licence

Code: MIT. ILT's name is used with permission and is not covered by the licence.
