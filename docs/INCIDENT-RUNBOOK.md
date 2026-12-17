# Incident response runbook: website

Based on the NIST SP 800-61 lifecycle: **Prepare → Detect & analyse → Contain → Eradicate & recover → Learn.**

## Roles

| Role | Who (in a real institute) | Responsibility |
|---|---|---|
| Incident lead | Head of IT | Decides, coordinates, owns the timeline |
| Technical responder | Web/IT officer | Investigates and fixes |
| Communications | Marketing + management | Student, staff and public messaging |
| Data protection | Data Protection Officer | Decides whether the breach must be reported under the PDPA |

## Severity

| Level | Example | Response time |
|---|---|---|
| **SEV1** | Site defaced, serving malware, or personal data exposed | Immediately, any hour |
| **SEV2** | Site down, or phishing campaign using the brand | Within 2 hours |
| **SEV3** | Spam wave on the enquiry form, a failing security scan | Next working day |

## Playbooks

### A. Website defaced or unexpected content
1. **Contain:** Cloudflare Pages → Deployments → **roll back** to the last known-good deployment (under 1 minute).
2. Check the GitHub audit log and recent commits on `main`. Who pushed, and from where?
3. Revoke suspicious sessions and tokens: GitHub (personal access tokens, deploy keys, OAuth apps) and the Cloudflare API tokens.
4. Rotate credentials and confirm 2FA on every account with access.
5. **Eradicate:** revert the malicious commit through a pull request so the gates re-run.
6. **Recover:** redeploy, then confirm the headers with `curl -I` and the Mozilla Observatory grade.

### B. Secret committed to the repository
1. **Revoke the secret at the provider first.** Deleting the commit is not enough, because it is already in clones and caches.
2. Issue a new secret and store it in Cloudflare/GitHub encrypted secrets, never in code.
3. Rewrite history only if needed (`git filter-repo`), and treat the secret as compromised either way.
4. Ask why gitleaks or push protection didn't stop it, and fix the gap.

### C. Phishing emails impersonating the institute
1. Collect samples with full headers. Check the DMARC aggregate reports.
2. Report lookalike domains to the registrar and to Sri Lanka CERT|CC.
3. Warn students and staff through official channels: *"We will never ask for fees through a new bank account."*
4. Move DMARC towards `p=reject` if it isn't there yet.

### D. Enquiry form abused (spam or DoS)
1. Cloudflare → Security → Events: identify the IPs, ASNs and countries involved.
2. Tighten the WAF rate-limit rule, or add a managed challenge to `/api/enquiry`.
3. If it continues, add Cloudflare Turnstile (update the CSP to allow `challenges.cloudflare.com`).

## Personal data breach

If enquiry data is ever stored and might be exposed, the Data Protection Officer assesses notification duties under the **Personal Data Protection Act No. 9 of 2022** to the Data Protection Authority and the people affected. Record what data was exposed, how many people were affected, the time window, and the actions taken.

## After every incident

A blameless review within 5 working days: timeline, root cause, what worked, what didn't, and action items with owners. Then update [THREAT-MODEL.md](THREAT-MODEL.md) and this runbook.
