# Evidence

Results are added here after each milestone. Nothing is claimed until it has been measured.

| Check | Tool | Result | Date |
|---|---|---|---|
| Policy, validation and API tests | `npm test` | 20 / 20 passing | 2026-12-17 |
| Local header and API probe | `curl` (path traversal → 404, cross-origin POST → 403, valid POST → 200) | Pass | 2026-12-17 |
| Pipeline gates (tests, gitleaks, Semgrep, CodeQL, ZAP) | GitHub Actions | All passing → [run](https://github.com/DarkKethaka82/ilt-secure-website/actions/runs/50095209607) | 2026-12-17 |
| OWASP ZAP baseline | ZAP 0.15 via Actions | 0 failures, 65 passes; first run raised 6 warnings: 2 fixed, 4 triaged with reasons in [`.zap/rules.tsv`](../.zap/rules.tsv) | 2026-12-17 |
| Security headers grade | Mozilla HTTP Observatory | _pending deployment_ | |
| TLS grade | Qualys SSL Labs | _pending deployment_ | |

## First pipeline run: what failed and how it was handled

The first run (17 Dec 2026) failed two gates. Both were resolved without weakening any check:

1. **gitleaks:** the GitHub Action crashes on a repository's first push (it asks git for the commit *before* the first commit). No leaks were found. The fix was to run gitleaks from its official, version-pinned container image across the full history.
2. **OWASP ZAP:** 0 failures, but 6 warnings, and the pipeline treats warnings as failures. Two were real and fixed (missing `Cross-Origin-Embedder-Policy`; an HTML comment exposing implementation detail). Four were reviewed and suppressed **with written reasons**: CSRF is handled by the Origin check rather than tokens; one false positive; two informational.
