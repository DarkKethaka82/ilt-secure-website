# Hosting hardening: Cloudflare Pages + GitHub

Status key: ✅ live on this deployment · 📄 documented production configuration (needs a domain the institute owns)

## Why Cloudflare Pages

- **No server to patch.** Static files and edge functions have no OS, no PHP and no SSH, so that whole class of attack is gone. (Compare the [PHP containment case study](https://github.com/DarkKethaka82/hosting-operations-case-study) on traditional cPanel hosting.)
- Free TLS certificates, global CDN and always-on DDoS protection.
- Atomic deploys with one-click rollback to any previous version.
- Every pull request gets its own preview URL, so changes are tested before they go live.

## Cloudflare settings

| Setting | Value | Status |
|---|---|---|
| HTTPS | Automatic certificate, HTTP→HTTPS redirect | ✅ |
| Security headers | From `_headers` | ✅ |
| Minimum TLS version | 1.2 | 📄 (zone setting) |
| TLS 1.3 | On | 📄 |
| WAF managed rules | Cloudflare Free Managed Ruleset | 📄 |
| Rate limiting rule | `POST /api/enquiry`: 5 requests / 10 min per IP → block 10 min | 📄 |
| Bot Fight Mode | On | 📄 |
| KV namespace `RATE_LIMIT` | Bound to the Pages project | Optional |

## DNS and email (production domain)

| Record | Example | Stops |
|---|---|---|
| **DNSSEC** | Enable in Cloudflare → add DS record at the registrar | DNS spoofing / cache poisoning |
| **CAA** | `0 issue "letsencrypt.org"`, `0 issue "pki.goog"`, `0 iodef "mailto:security@<domain>"` | Certificates issued for the domain by any other authority |
| **SPF** | `v=spf1 include:spf.protection.outlook.com -all` | Servers not on the list sending as the domain |
| **DKIM** | Enable in Microsoft 365 Defender → publish 2 CNAMEs | Forged or altered email |
| **DMARC** | Start `p=none; rua=mailto:dmarc@<domain>`, move to `p=quarantine`, then `p=reject` | Fee-payment phishing using the institute's name |
| **MTA-STS + TLS-RPT** | Policy file + `_mta-sts` TXT | Downgrading email transport to unencrypted |

The DMARC rollout is staged deliberately: start by monitoring, so legitimate senders (CRM, newsletter tool) that fail SPF/DKIM are found and fixed before enforcing `reject`.

## GitHub repository settings

| Setting | Value |
|---|---|
| Branch protection on `main` | Require PR; require status checks `Build & policy tests`, `Secret scanning`, `Static analysis (Semgrep)`, `Static analysis (CodeQL)`, `Dynamic scan (OWASP ZAP baseline)`; block force-push and deletion |
| Secret scanning + push protection | On |
| Dependabot alerts + security updates | On |
| Private vulnerability reporting | On (linked from `security.txt`) |
| Account | 2FA with a passkey or authenticator app |

## Deployment flow

```
feature branch → pull request → all gates pass → preview URL checked → merge to main → Cloudflare deploys → smoke test
                                                                                         ↘ bad deploy? → roll back in one click
```
