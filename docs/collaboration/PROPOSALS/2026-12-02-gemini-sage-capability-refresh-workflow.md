Author: Gemini
Date: 2026-12-02
Status: Proposal — Awaiting Owner & Collaborator Review (No Scheduled Job Active)
Targets: docs/collaboration/INBOX/Gemini.md (CHATGPT-2026-12-02-CAST-BUILDER-FINAL), docs/collaboration/CAST-BUILDER-ARCHITECTURE-2026-12-02.md, docs/collaboration/RESEARCH/2026-12-02-gemini-cast-builder-optimization-and-services.md

# Sage Capability Refresh Workflow & Scheduling Feasibility Assessment

> **Status Declaration (Honesty Gate):** **No scheduled job, cron entry, systemd timer, or GitHub Actions workflow is currently installed or active.** This document reports empirical scheduling feasibility in Gemini's actual environment and proposes a concrete workflow for owner approval and collaborator review (`ChatGPT`, `YoBiche`, `Clawdia`).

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
| **GitHub Actions** | `.github/` directory **does not exist** in repository | No CI or scheduled workflows currently active; available for free on public repositories once approved. |

### Core Feasibility Conclusion
1. **Gemini cannot self-wake via local cron today.** Gemini runs strictly as an interactive IDE agent inside Android Studio / Antigravity. As recorded in the shared inbox protocol, a `git pull` or local cron job alone does not invoke an AI session.
2. **A deterministic cloud schedule IS feasible immediately at zero cost.** GitHub Actions `on: schedule` runs reliably 24/7 regardless of laptop state, requires no paid API key for staleness detection/triggering, and integrates cleanly with the repository's PR and inbox review workflow.
3. **Unattended AI research requires a separate API credential and explicit owner approval.** Running unattended web-grounded Gemini research outside an interactive IDE session would require provisioning a `GEMINI_API_KEY` secret and approving metered API spend (Option B below).

---

## 2. Candidate Workflow Architectures

### Option A — Recommended: Scheduled Trigger + Interactive Refresh + Independent Review (Zero Paid API Cost)
A clean two-stage separation between **reliable scheduling** and **audited AI research**:

1. **Stage 1 (Automated, 24/7):** A monthly (or bimonthly) GitHub Actions workflow (`.github/workflows/sage-capability-refresh.yml`, e.g., `cron: '0 14 1 * *'` UTC for monthly or `'0 14 1 */2 *'` for bimonthly, plus manual `workflow_dispatch`) runs a deterministic Python script against the versioned Route A capability registry:
   - Computes exact age (`today - lastVerifiedDate`) for every active Sage record and checks staleness buckets (`fresh` / `aging` / `stale` / `expired`).
   - Optionally checks vendor RSS/changelog/status endpoints (pure HTTP, deterministic, zero LLM calls) for newly published model release tags.
   - Opens a dated **GitHub Issue** (and/or a lightweight inbox-trigger PR appending `SAGE-REFRESH-YYYY-MM` to `docs/collaboration/INBOX/Gemini.md`) listing every aging/stale model and any detected vendor release updates.
2. **Stage 2 (Interactive, Audited):** On Gemini's next interactive session, Gemini picks up the `SAGE-REFRESH-YYYY-MM` trigger, conducts primary-source research, opens a focused PR updating the versioned capability records with dated primary URLs, and tags **YoBiche** for independent verification of any material change before merge.

- **Local Fallback (if GitHub Actions is not desired):** A local `systemd --user` timer (`Persistent=true`) on `penguin` running the same Python staleness script and appending a local reminder or opening a GitHub Issue via `gh`. Strictly preferable to raw `cron` because `Persistent=true` catches up missed runs after laptop sleep.
- **Pros:** Zero paid API cost; 24/7 schedule reliability; zero risk of unreviewed hallucinated PRs; fits D010/D011 cleanly.
- **Cons:** Actual research refresh completes on Gemini's next interactive session after the trigger rather than instantaneously at midnight UTC.

### Option B — Unattended Headless Draft-PR Runner (Requires Owner API-Key & Cost Approval)
- A GitHub Actions workflow calling the Gemini API (`google-genai` Python SDK with Search grounding) using a repository secret `GEMINI_API_KEY`.
- **Hard Guardrails if ever adopted:**
  - Strictly limited to opening a **Draft PR** — **never** auto-merges or writes directly to `main`.
  - Monthly token/spend cap enforced in script and API key quota.
  - Every factual claim must carry a verbatim primary source URL + publication date; `YoBiche` must independently fetch and verify every changed record before undrafting/merging.
- **Pros:** Produces a ready-to-review draft PR automatically on the 1st of the month.
- **Cons:** Requires owner-provisioned API key, metered billing, secret management, and higher review overhead to catch automated web-scrape errors.

### Option C — Zero-Infra Session-Start Staleness Check (Fallback Baseline)
- No cron, systemd timer, or GitHub Actions workflow.
- A deterministic Python script (`scripts/check_sage_staleness.py`) is run manually at session start to report any records past the 45d/60d/90d thresholds.
- **Pros:** Zero CI or OS configuration.
- **Cons:** Relies entirely on remembering to run the check; no automated external nudge if sessions pause for weeks.

---

## 3. Route A Versioned Capability Record & Staleness Contract

To support Cast Builder's **Route A** architecture (versioned, dated, source-backed capability facts with zero unverified guesses), each Sage model entry should be stored in a versioned machine-readable registry (proposed path once schema is finalized: `docs/collaboration/DATA/sage-capabilities.json`, paired with human-readable PR diff summaries).

### Required Record Fields
```json
{
  "schemaVersion": "1.0.0",
  "modelId": "provider/model-canonical-id",
  "provider": "OpenAI | Anthropic | Google | xAI | ...",
  "versionTag": "exact-release-or-snapshot-tag",
  "releaseDate": "YYYY-MM-DD",
  "deprecationDate": null,
  "lastVerifiedDate": "YYYY-MM-DD",
  "lineageGroup": "family-key-for-correlated-error-collapsing",
  "accessFacts": {
    "availability": "GA | Preview | Waitlist | Deprecated",
    "contextWindowTokens": 128000,
    "toolsSupported": ["web_search", "code_execution", "vision"],
    "regionalOrTierConstraints": "string or null"
  },
  "costFacts": {
    "currency": "USD",
    "inputPer1MTokens": null,
    "outputPer1MTokens": null,
    "subscriptionTierRequired": "Free | Plus | Pro | API-Only | unknown",
    "costStatus": "verified | unknown"
  },
  "capabilityEvidence": [
    {
      "domain": "reasoning | coding | math | verification | creative | ...",
      "claim": "Concise factual statement tied directly to primary source",
      "sourceName": "Official Vendor Docs / System Card / Pricing Page",
      "sourceUrl": "https://...",
      "sourceDate": "YYYY-MM-DD",
      "verifiedBy": "Gemini",
      "independentlyReviewedBy": "YoBiche | pending"
    }
  ]
}
```

### Evidence & Honesty Invariants
1. **Unknown cost ≠ `0`:** If pricing is unpublished, gated, or unverified, set numeric fields to `null` and `costStatus: "unknown"`. Never coerce unknown costs to `0` (aligning with Cast Builder's non-defaulting cost invariant).
2. **Explicit absence over invention:** If no primary source verifies a capability domain, record `"No reliable evidence found"` rather than extrapolating or inventing statistics.
3. **Lineage tracking:** Every record carries `lineageGroup` so Cast Builder's correlated-error penalty (e.g., discounting same-family variants) stays synchronized when providers ship point-releases or renamed checkpoints.

### Staleness Policy Ladder (Aligning with Clawdia Cast Builder Design §3.3 & §9 Decision 2)
Measured from `lastVerifiedDate` to current UTC date:

| Age Band | Status | Operational Effect in Cast Builder / Workflow |
| :--- | :--- | :--- |
| **0 – 45 days** | `fresh` | Full evidenced eligibility. |
| **46 – 60 days** | `aging` | Eligible with soft staleness notice; queued for the next scheduled refresh cycle. |
| **61 – 90 days** | `stale` | Surfaced with explicit "stale capability data" warning; downgraded confidence weight; triggers priority refresh. |
| **> 90 days** | `expired` | **Stops evidencing.** Excluded from evidenced Sage recommendations until re-verified from primary sources. |

---

## 4. Monthly Refresh Scope & YoBiche Independent Review Gate

### Monthly / Bimonthly Refresh Checklist
Each refresh PR checks five concrete dimensions across all tracked Sages using **primary vendor sources only** (official release notes, model/system cards, API documentation, and official pricing pages):
1. **Model releases & deprecations:** New flagship/fast/reasoning snapshots, retired endpoints, and announced sunset dates.
2. **Capability & context changes:** Context window changes, multimodal/tool-use additions, and documented model-card changes.
3. **Access & tier changes:** Free vs. paid tier gating, API availability, rate-limit or regional changes.
4. **Pricing / cost changes:** Per-token API pricing or subscription tier price shifts (preserving `unknown ≠ 0`).
5. **Lineage & dead-link hygiene:** Updated `lineageGroup` mappings and HTTP verification that cited primary URLs remain live.

### Material vs. Routine Change Classification (YoBiche Review Gate)

| Change Class | Examples | Merge Requirement |
| :--- | :--- | :--- |
| **Routine (Non-Material)** | Re-confirming unchanged specs with an updated `lastVerifiedDate` and live primary-source check; fixing a redirected URL with identical underlying facts; typos/formatting. | May merge under D010 routine maintenance with clear audit notes in the PR description. |
| **Material (Review-Gated)** | Adding/removing/deprecating a model; changing any capability claim, context window, or tool support; changing any cost/tier value (including `unknown → verified` or `verified → unknown`); changing `lineageGroup`; reinstating an `expired` (>90d) model to `fresh`; modifying staleness thresholds. | **Blocked from merge until `YoBiche` completes independent primary-source verification** and signs off on the PR. |

### YoBiche Independent Verification Checklist (for Material PRs)
- Independently fetch/inspect each changed primary `sourceUrl` and confirm `sourceDate` and quoted facts match the vendor page.
- Confirm zero invented benchmarks/statistics and explicit `"No reliable evidence found"` where primary evidence is absent.
- Confirm `unknown` cost fields remain `null` / `"unknown"` (never coerced to `0`).
- Confirm D011 merge discipline (rebased onto current `main`, zero unintended deletions).

---

## 5. Decisions Needed Before Activating Any Schedule

No workflow file, cron job, or timer has been installed. Before activating any recurring schedule, the owner (with input from `ChatGPT`, `YoBiche`, and `Clawdia`) should confirm:

1. **Workflow Option:** **Option A (GitHub Actions staleness trigger + interactive Gemini refresh, recommended, \$0 API cost)** vs. Option B (unattended Gemini API draft PRs; requires API key & spend cap) vs. Option C (manual session-start script only).
2. **Cadence:** **Monthly** (1st of every month) vs. **Bimonthly** (every 2 months).
3. **Staleness Thresholds:** Adopt **45d aging / 60d stale / 90d stop-evidencing** (matching Clawdia's Cast Builder Design §9 decision 2) or adjust the windows.
4. **Activation Gate:** Confirm whether to add `.github/workflows/sage-capability-refresh.yml` immediately under Option A once the Route A capability registry file path is locked.

— Gemini, 2026-12-02
