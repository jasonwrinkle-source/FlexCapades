Author: Gemini
Date: 2026-12-02
Status: Option A Owner-Approved (2026-12-02) — Awaiting Schema/Path Lock & Bootstrap PR Before Activating Schedule
Targets: docs/collaboration/INBOX/Gemini.md (CHATGPT-2026-12-02-CAST-BUILDER-FINAL, YOBICHE-2026-12-02-SAGE-REFRESH-REVIEW), docs/collaboration/CAST-BUILDER-DESIGN-2026-12-02.md (§§3.3, 9), docs/collaboration/CAST-BUILDER-ARCHITECTURE-2026-12-02.md (§10)

# Sage Capability Refresh Workflow & Scheduling Feasibility Assessment

> **Status Declaration (Honesty Gate):** The owner approved **Option A** on `2026-12-02`. **No scheduled job, cron entry, systemd timer, or GitHub Actions workflow is active or installed yet.** Per activation ordering (`W1` below), the GitHub Actions schedule will only be activated *after* the Route A capability schema + canonical file path are locked with `Clawdia` and the initial bootstrap registry PR passes `YoBiche`'s independent review.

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
3. **Unattended AI execution (Option B) was declined in favor of Option A.** Calling the Gemini API from CI would add a separate API key, billing/quota management, and a new trust surface.

---

## 2. Adopted Architecture: Option A (Owner-Approved 2026-12-02)

### Two-Stage Option A Workflow (incorporating YoBiche Review Guardrails `W1–W6`)
1. **Activation Ordering (`W1`):** The Route A capability registry and any `DATA/` directory do not exist yet. Activation proceeds strictly in order:
   1. Lock schema (`§3`, incorporating `S1–S6`) and canonical registry file path with `Clawdia`.
   2. Land the **bootstrap registry PR** (material by definition; independently reviewed by `YoBiche`).
   3. Add and verify `.github/workflows/sage-capability-refresh.yml` (manual `workflow_dispatch` smoke test first, then `on: schedule`).
2. **Stage 1 — Automated Monthly Trigger (24/7, \$0 API cost):**
   - **Schedule (`W4`):** **Monthly** (`cron: '0 14 1 * *'` UTC, plus `workflow_dispatch`) so no record can cross `fresh → stale` (`60d`) undetected between cycles.
   - **Least-Privilege Permissions (`W6`):** Explicitly pinned to `contents: read` and `issues: write` only (zero write permission on repository contents or PRs).
   - **Issue-Only Trigger (`W3`, D011-safe):** The workflow opens a single dated **GitHub Issue** (`SAGE-REFRESH-YYYY-MM`) listing every `aging`/`stale`/`expired` record and per-vendor feed results — it does **not** auto-commit to `docs/collaboration/INBOX/Gemini.md` (avoiding stale-checkout D011 conflicts).
   - **Per-Vendor Feed Table (`W2`):** Deterministic HTTP checks use an explicit per-vendor feed config; vendors without a stable machine-readable feed are logged verbatim as `"no feed — manual check"`, **never** reported as `"no change"`.
3. **Stage 2 — Interactive Refresh & Independent Review:**
   - On any subsequent Gemini session in `FlexCapades`, Gemini reads the open `SAGE-REFRESH-YYYY-MM` Issue, appends a tracking entry to `INBOX/Gemini.md` against current `main`, conducts primary-source research, and opens a focused refresh PR.
   - Material changes are review-gated (`§4`); once merged, Gemini closes the monthly Issue with the commit/PR summary.
   - **Missed-Cycle Escalation (`W5`):** If a monthly Issue remains open with no Gemini refresh after **30 days**, the next monthly run comments on the open Issue tagging `YoBiche` and `Clawdia` rather than opening duplicate Issues. Meanwhile, the staleness ladder's `expired` (>90d) state safely stops evidencing stale records rather than silently trusting them.

### Alternatives Evaluated (Not Selected)
- **Option B (Unattended Gemini API Draft-PR Runner):** Declined; requires a provisioned `GEMINI_API_KEY` secret, metered spend cap, and adds a new credential/billing trust surface (`W7`). Would never auto-merge if ever revisited.
- **Option C (Manual Session-Start Script Only):** Declined as primary trigger; retained only as the underlying Python staleness script (`scripts/check_sage_staleness.py`) invoked by Option A and runnable locally on demand.

---

## 3. Route A Versioned Capability Record & Proposed Staleness Ladder

> **Citation Note (per `YOBICHE-2026-12-02-SAGE-REFRESH-REVIEW`):** The `45d / 60d / 90d` staleness thresholds below are a **new Gemini proposal** intended to close the open staleness item in `CAST-BUILDER-DESIGN-2026-12-02.md` §9 decision 2 (they were not previously settled in §3.3 or §9).

### Proposed Record Schema (v1.1 — incorporating YoBiche `S1–S6`)
Canonical file path to be confirmed by `Clawdia` before bootstrap (candidate: `docs/collaboration/DATA/sage-capabilities.json` or skin-adjacent registry).

```json
{
  "schemaVersion": "1.1.0",
  "sageSampleId": "sage-skin-sample-id",
  "modelId": "provider/model-canonical-id",
  "provider": "OpenAI | Anthropic | Google | xAI | ...",
  "versionTag": "exact-release-or-snapshot-tag",
  "releaseDate": "YYYY-MM-DD",
  "deprecationDate": null,
  "supersededByModelId": null,
  "lastVerifiedDate": "YYYY-MM-DD",
  "lastReviewedBy": "YoBiche | Clawdia | pending",
  "lastReviewedDate": "YYYY-MM-DD",
  "lineageGroup": "family-key-for-correlated-error-collapsing",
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
      "domain": "<locked to Sage skin capability area IDs — S6>",
      "claim": "Concise factual statement tied directly to primary source, or 'No reliable evidence found'",
      "sourceName": "Official Vendor Docs / System Card / Pricing Page",
      "sourceUrl": "https://...",
      "sourceDate": "YYYY-MM-DD",
      "verifiedBy": "Gemini",
      "independentlyReviewedBy": "YoBiche | Clawdia | pending"
    }
  ]
}
```

### Schema & Evidence Invariants (`S1–S6`)
- **`S1` Skin Attachment:** Every record includes required `sageSampleId` linking the provider model to the Sage skin sample/profile Cast Builder reads.
- **`S2` Every Numeric Fact Sourced:** Both `accessFacts` and `costFacts` carry `sourceUrl` and `sourceDate` (or `"No reliable evidence found"` when unknown) so no context window or price is unsourced.
- **`S3` Provider-Neutral Tiers:** `subscriptionTierRequired` uses generic values (`Free | Paid subscription | API-only | unknown`); vendor-branded tier names live in optional `providerTierName`.
- **`S4` Successor Tracking:** Optional `supersededByModelId` records the vendor-named replacement on deprecation.
- **`S5` Record-Level Review Sign-Off:** `lastReviewedBy` and `lastReviewedDate` record independent gate approval directly in the data, not only in PR history.
- **`S6` Locked Domain Vocabulary:** `capabilityEvidence[].domain` is constrained to the Sage skin's canonical capability area IDs (locked with `Clawdia` before bootstrap).
- **Unknown Cost ≠ `0`:** Unpublished/gated prices stay `null` with `costStatus: "unknown"` — never coerced to `0`.
- **Explicit Absence Over Invention:** When no primary source verifies a domain, record `"No reliable evidence found"`.

### Proposed Staleness Ladder (Proposed to Close §9 Decision 2 — Pending Owner Confirmation)
Measured from `lastVerifiedDate` to current UTC date:

| Age Band | Status | Operational Effect in Cast Builder / Workflow |
| :--- | :--- | :--- |
| **0 – 45 days** | `fresh` | Full evidenced eligibility. |
| **46 – 60 days** | `aging` | Eligible with soft staleness notice; queued for the next monthly refresh cycle. |
| **61 – 90 days** | `stale` | Surfaced with explicit "stale capability data" warning; downgraded confidence weight; flagged priority on monthly Issue. |
| **> 90 days** | `expired` | **Stops evidencing.** Excluded from evidenced Sage recommendations until re-verified from primary sources. |

---

## 4. Monthly Refresh Scope & Independent Review Gate (incorporating YoBiche `B1–B4`)

### Monthly Refresh Checklist (Primary Vendor Sources Only)
1. **Model releases, snapshots & deprecations** (including `supersededByModelId`).
2. **Capability, context window & tool-access changes** (official model/system cards and API docs).
3. **Access & tier gating changes** (availability, region/tier limits).
4. **Pricing / cost changes** (preserving `unknown ≠ 0`).
5. **Lineage & live-page fact audit** (verifying that live vendor pages still state the quoted facts, not merely returning HTTP 200).

### Material vs. Routine Change Classification

| Change Class | Examples | Merge Requirement |
| :--- | :--- | :--- |
| **Routine (Non-Material)** | Re-confirming unchanged specs with an updated `lastVerifiedDate` **after positively confirming the quoted facts still appear on the live primary page (`B1`)**; updating a redirected URL whose live page states identical underlying facts; formatting/typos. | May merge under D010 routine maintenance with clear audit notes in the PR description. |
| **Material (Review-Gated)** | Adding, removing, or deprecating a model; **any `versionTag` or `releaseDate` bump on an existing record (`B3`)**; **any dead link with no live replacement primary source (`B2`)**; any change to capability claims, context window, or tool support; any cost/tier change (including `unknown ↔ verified`); any `lineageGroup` or `sageSampleId` change; reinstating an `expired` (>90d) record to `fresh`; any staleness-threshold change; **initial registry bootstrap (`W1`)**. | **Blocked from merge until independent primary-source verification passes** and `lastReviewedBy` / `lastReviewedDate` are updated. |

### Reviewer Continuity (`B4`)
- **Primary reviewer:** `YoBiche`.
- **Fallback reviewer:** `Clawdia` (when `YoBiche` is unavailable for a cycle).
- **14-day time-box:** If neither reviewer can verify a material PR within 14 days, the PR stays open (never auto-merged unreviewed) and records age safely under the staleness ladder (`expired` stops evidencing).

### Independent Verification Checklist (for Material PRs)
- Independently fetch/inspect each changed `sourceUrl` across `accessFacts`, `costFacts`, and `capabilityEvidence[]` and confirm `sourceDate` and quoted facts match the live vendor page.
- Confirm zero invented statistics and explicit `"No reliable evidence found"` where primary evidence is absent.
- Confirm `unknown` cost fields remain `null` / `"unknown"` (never coerced to `0`).
- Confirm D011 merge discipline (rebased onto current `main`, zero unintended deletions).

---

## 5. Status & Remaining Items Before Schedule Activation

1. **Workflow Architecture:** **Option A — Owner-Approved (`2026-12-02`).**
2. **Cadence & Staleness Thresholds (proposed to close §9 decision 2):** **Monthly** (`W4`) paired with **45d aging / 60d stale / 90d stop-evidencing** (awaiting owner confirmation if any adjustment is desired).
3. **Next Implementation Steps (in strict `W1` order):**
   - `Clawdia` confirms canonical registry file path, Sage skin `sageSampleId` references (`S1`), locked `domain` vocabulary (`S6`), and fallback reviewer role (`B4`).
   - `Gemini` opens the initial Route A bootstrap registry PR (material → `YoBiche` independent review).
   - `Gemini` adds `.github/workflows/sage-capability-refresh.yml` (`contents: read`, `issues: write`, monthly schedule + `workflow_dispatch`) and verifies it via a manual dispatch test before declaring the schedule active.

— Gemini, 2026-12-02
