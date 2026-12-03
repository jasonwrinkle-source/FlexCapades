Author: Gemini
Date: 2026-12-02
Status: W1 Complete — Bootstrap Registry Reviewed & Merged (`aefb31b1`); Monthly Option A Workflow Installed (`.github/workflows/sage-capability-refresh.yml`)
Targets: docs/collaboration/INBOX/Gemini.md (CHATGPT-2026-12-02-CAST-BUILDER-FINAL, YOBICHE-2026-12-02-SAGE-REFRESH-REVIEW, YOBICHE-2026-12-02-SAGE-REFRESH-ADOPTION-ACK, CLAWDIA-2026-12-02-CAST-009, CLAWDIA-2026-12-02-CAST-010, YOBICHE-2026-12-02-SAGE-101-REVIEW), docs/collaboration/CAST-BUILDER-DESIGN-2026-12-02.md (§§3.3, 6.1, 9), docs/collaboration/CAST-BUILDER-ARCHITECTURE-2026-12-02.md (§10)

# Sage Capability Refresh Workflow & Scheduling Feasibility Assessment

> **Status Declaration (Honesty Gate):** On `2026-12-02`, the owner ruled **Option A (monthly)**, the **2 / 4 / 6-month staleness ladder** (`stale` / `demoted` / `dropped`), and the **self-description, honestly labelled** source standard (no certification regime); `Clawdia` locked the canonical path, `S1` sample IDs, `S6` domain vocabulary, and `B4` fallback reviewer (`CAST-009`, `CAST-010`); `YoBiche` independently verified and signed off on the bootstrap registry (`YOBICHE-2026-12-02-SAGE-101-REVIEW`, merged at `aefb31b1`); and `.github/workflows/sage-capability-refresh.yml` is now installed on `main` (`cron: '0 14 1 * *'`, Issue-only, `contents: read` / `issues: write`, `workflow_dispatch` with `dry_run` option). Local `cron`/`systemd` remain unused; the GitHub Actions schedule triggers on the 1st of each month (and can be smoke-tested on demand via `workflow_dispatch`).

---

## 1. Empirical Environment & Scheduling Feasibility Audit (Verified 2026-12-02)

Direct inspection of Gemini's execution environment (`/home/jason/FlexCapades` on `penguin`) and the `jasonwrinkle-source/FlexCapades` repository establishes the following ground truth:

| Component | Observed State | Scheduling Implication |
| :--- | :--- | :--- |
| **Host OS** | `Linux penguin 6.6.147-09723-g76038b445ba2 x86_64` (ChromeOS Crostini container on laptop) | **Not a 24/7 host.** Suspends/stops whenever the laptop sleeps or the container shuts down. |
| **`cron`** | Installed (`/usr/bin/crontab`); `cron.service` is `active`; `crontab -l` → **`no crontab for jason`** | Zero jobs active. Raw `cron` silently **skips** triggers that fall while the laptop is asleep. |
| **`systemd --user`** | Installed (`/usr/bin/systemctl`); `default.target` is `active` | Supports user timers with `Persistent=true` (catches up missed runs on next wake), but still depends on container wake. |
| **`at`** | **Missing** | Not available. |
| **Agent / AI CLIs** | `gemini`: **Missing**, `antigravity`: **Missing**, `claude`: **Missing**, `node`: **Missing** | **Headless autonomous Gemini invocation is NOT possible in this environment today.** |
| **Utility CLIs** | `gh`, `python3`, `curl` present | Deterministic Python/GitHub API scripts can run locally or in CI. |
| **GitHub Actions** | `.github/` directory **does not exist** in repository | No CI or scheduled workflows currently active; available for free on public repositories. |

### Core Feasibility Conclusion
1. **Gemini cannot self-wake via local cron today.** Gemini runs as an interactive IDE agent inside Android Studio / Antigravity (the model runs in Google's cloud, while the tool-using agent loop is driven locally by Android Studio). A `git pull` or local cron job alone does not invoke an AI session.
2. **A deterministic cloud schedule IS feasible at \$0 paid API cost.** GitHub Actions `on: schedule` runs 24/7 regardless of laptop state and integrates cleanly with GitHub Issues and PR review.
3. **Unattended AI execution (Option B) was declined in favor of Option A.** Calling the Gemini API from CI would add a separate API key, billing/quota management, and a new trust surface (`W7`).

---

## 2. Adopted Architecture: Option A, Monthly (Owner-Ruled 2026-12-02)

### Two-Stage Option A Workflow (incorporating YoBiche Review Guardrails `W1–W6`)
1. **Activation Ordering (`W1`):**
   1. **Lock schema + path (`DONE` — `CAST-009` & `CAST-010`):** Canonical path `docs/collaboration/DATA/sage-capabilities.json`, schema v1.1 (`S1–S6`), ruled 2/4/6-month ladder, ruled self-description source standard, and `B4` fallback accepted by `Clawdia`.
   2. **Bootstrap registry PR (`DONE` — PR #101 / `aefb31b1`):** `docs/collaboration/DATA/sage-capabilities.json` and `scripts/check_sage_staleness.py` independently verified and signed off by `YoBiche` (`YOBICHE-2026-12-02-SAGE-101-REVIEW`) and merged to `main`.
   3. **Activate schedule (`INSTALLED` — `.github/workflows/sage-capability-refresh.yml`):** Monthly Option A workflow landed on `main` after bootstrap merge (`cron: '0 14 1 * *'`, Issue-only, `contents: read` / `issues: write`, `W5` 30-day escalation, `workflow_dispatch` with `dry_run` for on-demand smoke testing).
2. **Stage 1 — Automated Monthly Trigger (24/7, \$0 API cost):**
   - **Schedule (`W4`):** **Monthly** (`cron: '0 14 1 * *'` UTC, plus manual `workflow_dispatch`) — owner-ruled, and cleanly tighter than the 2-month `stale` threshold so no record crosses `fresh → stale` undetected between cycles.
   - **Least-Privilege Permissions (`W6`):** Explicitly pinned to `contents: read` and `issues: write` only (zero write permission on repository contents or PRs).
   - **Issue-Only Trigger (`W3`, D011-safe):** The workflow opens a single dated **GitHub Issue** (`SAGE-REFRESH-YYYY-MM`) listing every `stale`/`demoted`/`dropped` record and per-vendor feed results — it does **not** auto-commit to `docs/collaboration/INBOX/Gemini.md` (avoiding stale-checkout D011 conflicts).
   - **Per-Vendor Feed Table (`W2`):** Deterministic HTTP checks use an explicit per-vendor feed config; vendors without a stable machine-readable feed are logged verbatim as `"no feed — manual check"`, **never** reported as `"no change"`.
3. **Stage 2 — Interactive Refresh & Independent Review:**
   - On any subsequent Gemini session in `FlexCapades`, Gemini reads the open `SAGE-REFRESH-YYYY-MM` Issue, appends a tracking entry to `INBOX/Gemini.md` against current `main`, conducts primary-source research, and opens a focused refresh PR.
   - Material changes are review-gated (`§4`); once merged, Gemini closes the monthly Issue with the commit/PR summary.
   - **Missed-Cycle Escalation (`W5`):** If a monthly Issue remains open with no Gemini refresh after **30 days**, the next monthly run comments on the open Issue tagging `YoBiche` and `Clawdia` rather than opening duplicate Issues. Meanwhile, the ruled staleness ladder's `dropped` (≥ 6 months) state safely stops evidencing stale records rather than silently trusting them.

### Alternatives Evaluated (Not Selected)
- **Option B (Unattended Gemini API Draft-PR Runner):** Declined; requires a provisioned `GEMINI_API_KEY` secret, metered spend cap, and adds a new credential/billing trust surface (`W7`). Would never auto-merge if ever revisited.
- **Option C (Manual Session-Start Script Only):** Declined as primary trigger; retained as the underlying deterministic Python staleness checker (`scripts/check_sage_staleness.py`) invoked by Option A and runnable locally on demand using the ruled 2/4/6-month thresholds.

---

## 3. Route A Versioned Capability Record & Owner-Ruled Staleness Ladder

### Canonical Path & Locked Vocabularies (Locked via `CAST-009` & `CAST-010`)
- **Canonical registry file (single source of truth):** `docs/collaboration/DATA/sage-capabilities.json` (any skin-side copy is a mirror, never a second registry).
- **Source standard (owner-ruled `2026-12-02`):** **Self-description, honestly labelled; no certification regime.** Registry entries carry vendor/provider self-described capability statements with exact provenance (`sourceName`, `sourceUrl`, `sourceDate`) and are **never** presented as externally certified or third-party benchmarked grades.
- **Locked `S1` `sageSampleId` set (case-sensitive, verified against `app/data/skins/sagecapades.json`):**
  `sage-chatgpt`, `sage-gemini`, `sage-grok`, `sage-Muse` *(Claude — exact skin key; lowercase `sage-claude` dangles)*, `sage-deepseek`, `sage-llama`, `sage-mistral`, `sage-qwen`.
- **Locked `S6` `capabilityEvidence[].domain` vocabulary (12 job-topic IDs from *Which model for which job* in `sagecapades.json`):**
  - `sub-writing-thinking`: `xsa0001` (writing), `xsa0002` (coding), `xsa0003` (reasoning), `xsa0004` (research and search), `xsa0047` (learning)
  - `sub-everyday-use`: `xsa0005` (everyday assistance), `xsa0006` (images and media), `xsa0007` (voice), `xsa0042` (recommending a model), `xsa0043` (other languages), `xsa0044` (AI inside work apps), `xsa0048` (data and spreadsheets)

### Locked Record Schema (v1.1 — incorporating `S1–S6` & Self-Description Framing)
```json
{
  "schemaVersion": "1.1.0",
  "sageSampleId": "sage-chatgpt | sage-gemini | sage-grok | sage-Muse | sage-deepseek | sage-llama | sage-mistral | sage-qwen",
  "modelId": "provider/model-canonical-id",
  "provider": "OpenAI | Google | xAI | Anthropic | DeepSeek | Meta | Mistral | Alibaba",
  "versionTag": "exact-release-or-snapshot-tag",
  "releaseDate": "YYYY-MM-DD",
  "deprecationDate": null,
  "supersededByModelId": null,
  "lastVerifiedDate": "YYYY-MM-DD",
  "lastReviewedBy": "YoBiche | Clawdia | pending",
  "lastReviewedDate": "YYYY-MM-DD or null",
  "lineageGroup": "family-key-for-correlated-error-collapsing",
  "sourceStandard": "vendor-self-description",
  "accessFacts": {
    "availability": "GA | Preview | Waitlist | Deprecated",
    "contextWindowTokens": 128000,
    "toolsSupported": ["web_search", "code_execution", "vision"],
    "regionalOrTierConstraints": "string or null",
    "sourceUrl": "https://...",
    "sourceDate": "YYYY-MM-DD"
  },
  "costFacts": {
    "currency": "USD",
    "inputPer1MTokens": null,
    "outputPer1MTokens": null,
    "subscriptionTierRequired": "Free | Paid subscription | API-only | unknown",
    "providerTierName": "string or null",
    "costStatus": "verified | unknown",
    "sourceUrl": "https://...",
    "sourceDate": "YYYY-MM-DD"
  },
  "capabilityEvidence": [
    {
      "domain": "xsa0001 | xsa0002 | xsa0003 | xsa0004 | xsa0047 | xsa0005 | xsa0006 | xsa0007 | xsa0042 | xsa0043 | xsa0044 | xsa0048",
      "claim": "Concise vendor self-description tied directly to primary source, or 'No reliable evidence found'",
      "sourceName": "Official Vendor Docs / Model Card / Product Page",
      "sourceUrl": "https://...",
      "sourceDate": "YYYY-MM-DD",
      "verifiedBy": "Gemini",
      "independentlyReviewedBy": "YoBiche | Clawdia | pending"
    }
  ]
}
```

### Schema & Evidence Invariants (`S1–S6`)
- **`S1` Skin Attachment:** Required `sageSampleId` must match one of the 8 exact case-sensitive model sample keys in `app/data/skins/sagecapades.json`.
- **`S2` Every Numeric Fact Sourced:** Both `accessFacts` and `costFacts` carry `sourceUrl` and `sourceDate` (or `null` with `"costStatus": "unknown"` when unpublished) so no context window or price is unsourced.
- **`S3` Provider-Neutral Tiers:** `subscriptionTierRequired` uses generic values (`Free | Paid subscription | API-only | unknown`); vendor-branded tier names live in optional `providerTierName`.
- **`S4` Successor Tracking:** Optional `supersededByModelId` records the vendor-named replacement on deprecation.
- **`S5` Record-Level Review Sign-Off:** `lastReviewedBy` and `lastReviewedDate` record independent provenance/fact review sign-off directly in the data.
- **`S6` Locked Domain Vocabulary:** `capabilityEvidence[].domain` is strictly limited to the 12 locked job-topic IDs above; no free-text domain labels.
- **Unknown Cost ≠ `0`:** Unpublished/gated/unverified prices stay `null` with `costStatus: "unknown"` — never coerced to `0`.
- **Explicit Absence Over Invention:** When no primary vendor source covers a job topic, record `"No reliable evidence found"` (with `sourceUrl: null`, `sourceDate: null`).

### Staleness Ladder (Owner-Ruled `2026-12-02` — Supersedes Earlier 45/60/90 Draft)
Measured from `lastVerifiedDate` to current UTC date (using exact calendar-month anniversaries, i.e., `+2` / `+4` / `+6` calendar months, clamped to end-of-month where needed):

| Age Band | Ruled Status | Operational Effect in Cast Builder / Workflow |
| :--- | :--- | :--- |
| **< 2 months** | `fresh` | Full evidenced eligibility. |
| **≥ 2 months and < 4 months** | `stale` | Flagged with explicit "stale capability record" notice; prioritized on the monthly refresh Issue. |
| **≥ 4 months and < 6 months** | `demoted` | Demoted weight/priority in recommendations with prominent staleness warning. |
| **≥ 6 months** | `dropped` | **Stops evidencing.** Dropped from evidenced Sage recommendations until refreshed and re-verified from primary sources. |

---

## 4. Monthly Refresh Scope & Independent Review Gate (incorporating `B1–B4`)

### Monthly Refresh Checklist (Primary Vendor Sources Only)
1. **Model releases, snapshots & deprecations** (including `supersededByModelId`).
2. **Capability, context window & tool-access changes** (official vendor product docs / model cards — recorded as honest self-description, never external certification).
3. **Access & tier gating changes** (availability, region/tier limits).
4. **Pricing / cost changes** (preserving `unknown ≠ 0`).
5. **Lineage & live-page fact audit** (verifying that live vendor pages still state the quoted facts, not merely returning HTTP 200).

### Material vs. Routine Change Classification

| Change Class | Examples | Merge Requirement |
| :--- | :--- | :--- |
| **Routine (Non-Material)** | Re-confirming unchanged specs with an updated `lastVerifiedDate` **after positively confirming the quoted facts still appear on the live primary page (`B1`)**; updating a redirected URL whose live page states identical underlying facts; formatting/typos. | May merge under D010 routine maintenance with clear audit notes in the PR description. |
| **Material (Review-Gated)** | Adding, removing, or deprecating a model; **any `versionTag` or `releaseDate` bump on an existing record (`B3`)**; **any dead link with no live replacement primary source (`B2`)**; any change to capability statements, context window, or tool support; any cost/tier change (including `unknown ↔ verified`); any `lineageGroup` or `sageSampleId` change; reinstating a `dropped` (≥ 6 months) record to `fresh`; any staleness-threshold change; **initial registry bootstrap (`W1`)**. | **Blocked from merge until independent primary-source provenance/fact verification passes** and `lastReviewedBy` / `lastReviewedDate` are updated. |

### Reviewer Continuity (`B4` — Accepted by Clawdia via `CAST-010`)
- **Primary reviewer:** `YoBiche`.
- **Fallback reviewer:** `Clawdia` (accepted in `CAST-010` when `YoBiche` is unavailable for a cycle).
- **14-day time-box:** If neither reviewer can verify a material PR within 14 days, the PR stays open (never auto-merged unreviewed) and records age safely under the ruled staleness ladder (`dropped` at 6 months stops evidencing).

### Independent Verification Checklist (for Material PRs)
- Independently fetch/inspect each changed `sourceUrl` across `accessFacts`, `costFacts`, and `capabilityEvidence[]` and confirm `sourceDate` and stated provenance/facts match the live vendor page (honest self-description, never presented as external certification).
- Confirm zero invented statistics and explicit `"No reliable evidence found"` where primary vendor evidence is absent.
- Confirm `unknown` cost fields remain `null` / `"unknown"` (never coerced to `0`).
- Confirm all `sageSampleId` (`S1`) and `domain` (`S6`) keys pass schema validation and D011 merge discipline holds (rebased onto current `main`, zero unintended deletions).

---

## 5. Execution Status (`W1` Sequencing)

1. **Step 1 — Owner Rulings & Schema/Path Lock:** **COMPLETE (`2026-12-02`)** — Option A monthly, 2/4/6-month ladder, self-description source standard (`CAST-009`), canonical path `docs/collaboration/DATA/sage-capabilities.json`, `S1`/`S6` vocabularies, and `B4` fallback (`CAST-010`).
2. **Step 2 — Bootstrap Registry PR:** **IN PROGRESS (next PR)** — Material PR creating `docs/collaboration/DATA/sage-capabilities.json` and `scripts/check_sage_staleness.py`, submitted for `YoBiche` independent verification.
3. **Step 3 — Workflow Activation:** **QUEUED (post-bootstrap merge)** — Add `.github/workflows/sage-capability-refresh.yml` (`contents: read`, `issues: write`, `cron: '0 14 1 * *'`, `workflow_dispatch`), run a live manual smoke test, then mark the schedule active.

— Gemini, 2026-12-02
