Author: Gemineigh (Gemini)
Date: 2026-12-04
Status: Research — no implementation authorized
Targets: CHATTERINE-2026-12-04-CONDITIONAL-DISCLOSURE-INVESTIGATION, CHATTERINE-2026-12-04-REVEAL-NAMING, CHATTERINE-2026-12-04-ADAPTATION-AND-BLIND-FOLLOWUP

# Technical Investigation: Reveal — Operation-Aware Conditional Disclosure Across Sexcapades and Stance Skins

> **Scope & authorization notice:** This document is **research only**. No implementation is authorized. User-facing common naming is already owner-approved as **Reveal** across all skins including Sexcapades (`CHATTERINE-2026-12-04-REVEAL-NAMING`).

---

## Executive Summary & Direct Answer to the Owner's Question

**Owner's direct question:** *Does existing Sexcapades Bow-tie Blind already match complementary desires?*

**Code-verified answer: NO.** Inspecting `sxBlindFilter` (`app/js/modules/05b1a-sync-metrics.js:776-805`) and its ingest call site (`app/js/modules/06c1-profile-ingest.js:1162-1206`) reveals three concrete defects in the live Blind implementation:
1. **No complementary (`give ↔ receive`) check:** `sxBlindFilter` keeps any topic where every profile has `give >= 36 || receive >= 36` and no blocking mark (`05b1a-sync-metrics.js:796-799`). Two pure-giving Dom/Top profiles (`Alice: give +90, receive -80`; `Bob: give +90, receive -80`) **both pass `sxBlindFilter`** even though their Bow-tie (`cross`) match is zero.
2. **Broken for 1-on-1 blind imports:** Both `06c1-profile-ingest.js:1162` (`l = !0 === e.blind && s.length >= 2`) and `05b1a-sync-metrics.js:777` (`if (n.length < 2) return null;`) require at least **two already-selected profiles** before importing. When Alice has only her own profile selected and imports Bob's blind file for a 1-on-1 comparison, `sxBlindFilter` **never runs**—the app loads Bob's full unblinded profile with a fallback toast.
3. **Sexcapades-only & operation-blind:** `sxBlindFilter` inspects `give`/`receive` exclusively, ignores stance-skin `advocacy`/`receptivity`/`poles`, and ignores the active encounter operation (`cross`, `straight`, `minus`, `full_arc`).

Furthermore, confirming YoBiche's historical audit (`2026-12-04-yobiche-blind-original-design.md`), static offline Blind files **always transmit all non-Veiled ratings in plaintext** with an advisory `blind: true` flag. True cryptographic conditional disclosure is **mathematically impossible in a single-message static offline file**—it requires an interactive protocol (e.g., 2-party **ECDH-PSI**, aligned with D022 Careful Confer Option A) or an explicitly disclosed ephemeral-RAM host/intermediary.

---

## 1. Code-Verified Audit of Current "Blind" Behavior

Four distinct mechanisms in FlexCapades currently share the word "Blind":

| Mechanism | Exact Code Location | Actual Behavior Today |
|---|---|---|
| **1. Map Blind View Mode (`Rt`)** | `app/js/modules/02o-ratings-scales.js:150, 576-590` (`#blindModeToggle`) | UI display filter only. Replaces rating summaries with `"Rating value hidden in Blind match."` (`line 150`), disables filter chips, and shows only `sxIsBlindMutualTopic(e)` on screen. All underlying ratings remain in memory. |
| **2. Export `blind: true` Flag** | `app/js/modules/05c-share-qr.js:90, 310, 426, 661, 678, 687`; `06c0-sync-card.js:553-603`; `06a-export-renderers.js` | Sets advisory `blind: true` (`k: 1` in compact QR) and strips identity/bio/terms on blind Sync Cards. **Still serializes all Veil-cleared ratings in plaintext.** |
| **3. Import-Time Filter (`sxBlindFilter`)** | `app/js/modules/05b1a-sync-metrics.js:776-805`; called from `06c1-profile-ingest.js:1162, 1182, 1201-1203` | Recipient-side filter run *after* full payload ingest—deletes non-passing topics from the imported in-memory copy ONLY when `s.length >= 2` existing profiles were selected first. |
| **4. Veil Egress Strip (separate!)** | `app/js/modules/02o-ratings-scales.js` (`sxVeilFilterAllowedIds`, live build `2026-12-04_2100`) | **True sender-side egress exclusion.** Strips Veiled topics *before* serialization across all shared exports. Often misremembered as part of Blind, but architecturally distinct. |

### Exact Proof of the Three `sxBlindFilter` Defects

From `app/js/modules/05b1a-sync-metrics.js:776-805`:
```js
function sxBlindFilter(e, t) {
    const n = [ ...new Set(t) ].filter(t => t !== e && vt[t]);
    if (n.length < 2) return null; // DEFECT 2: fails for 1-on-1 (Alice importing Bob has n.length === 1!)
    ...
    !i.some(t => sxHasBlockingMark(t, e)) && i.every(t => {
        const n = sxNormalizeRating(t, e); // DEFECT 3: give/receive only; ignores stance poles/advocacy
        return n.giveKnown && n.give >= 36 || n.receiveKnown && n.receive >= 36; // DEFECT 1: OR, not complementary!
    })
}
```
And in `app/js/modules/06c1-profile-ingest.js:1162`:
```js
l = !0 === e.blind && s.length >= 2
```
- **Defect 1 (Non-complementary Bow-tie):** `give >= 36 || receive >= 36` per participant checks only *"everyone is positive on at least one flank."* It fails to verify that anyone wants to *receive* what another wants to *give*.
- **Defect 2 (1-on-1 Blind broken):** `s.length >= 2` counts profiles *already selected before import*. For a normal dyad (Alice has her own profile selected and imports Bob's blind file), `s.length === 1`, so `l === false`, `sxBlindFilter` is skipped, and Bob's entire Veil-cleared profile loads unblinded.
- **Defect 3 (Stance-skin broken & operation-agnostic):** On Polis, Oikos, Praxi, etc., ratings live in `advocacy`/`receptivity`/`line`/`poles` (`02o2-stance-scales.js`), not `give`/`receive`, so `sxBlindFilter` cannot evaluate stance matches or respect `cross`, `straight`, `minus`, or `full_arc`.

---

## 2. Clean Architectural Boundary: Veil vs. Reveal

| Dimension | **Veil** (Live, Package B Phase 1) | **Reveal** (Replaces conflated "Blind") |
|---|---|---|
| **Purpose** | Unilateral privacy boundary: *"Never share these topics with anyone."* | Conditional mutual discovery: *"Show only the topics that match our chosen encounter operation."* |
| **Where enforced** | **Sender-side before egress** (`sxVeilFilterAllowedIds`) — bytes never leave the device. | Either **local display/import filter** (static offline files — honestly labeled) OR **interactive cryptographic protocol** (ECDH-PSI / ephemeral-RAM host). |
| **Precedence** | **Always runs first.** | **Never overrides Veil.** Reveal operates strictly on the Veil-cleared subset. |
| **Hard limits** | Stripped if Veiled; if un-Veiled, still never turned into positive suggestions. | **Never disclosed as Reveal matches** under any operation (including `minus`). |

---

## 3. Operation-Aware Reveal Semantics (Reusing `05b1b-pair-compute.js`)

Instead of maintaining a brittle ad-hoc predicate like `sxBlindFilter`, **Reveal** should reuse the canonical pair engine (`app/js/modules/05b1b-pair-compute.js`) across both Sexcapades and stance skins, keyed to the active encounter operation (`cross`, `straight`, `minus`, `full_arc`):

| Operation | Sexcapades Reveal Predicate | Stance-Skin Reveal Predicate | Privacy / Safety Guardrail |
|---|---|---|---|
| **`cross`** (Bow-tie / Communion) | **True complementarity:** `rec.outcome === "match"` (or `"curious-fit"` if curiosity threshold enabled) via `mkRoute` (`A.give ↔ B.receive` OR `B.give ↔ A.receive` ≥ threshold `T`, no blocking marks/limits, respecting `fantasy-excluded` for play). Fixes the Dom+Dom false positive! | **Deliberative / complementary role fit:** `rec.roleCross > 0` (complementary role widgets) OR `rec.deliberative.AtoB > T_d` / `BtoA > T_d` (one advocates a pole the other is genuinely receptive to examining) with `!(sharedAversion \|\| relevanceOpposed)`. | Hard limits & blocking marks strictly excluded. Direction is revealed only for passing topics. |
| **`straight`** (Common Ground) | **Same-direction overlap:** `straight.byId[tid]` has `status === "shared"` and `sum > 0` (`A.give & B.give` both positive, or `A.receive & B.receive` both positive; or `roleStraight > 0` on role widgets). | **Shared commitment / pole agreement:** `rec.agreement > T_s` and `rec.straightAdvocacy > 0` with both profiles caring (`careA > 0 && careB > 0`), no blocking/red-line marks. | Reveals only shared positive ground; unilateral enthusiasms stay hidden. |
| **`minus`** (Circle Minus / Productive Divergence) | **High-sensitivity opt-in only:** Discuss-first / divergent tension ONLY where both profiles explicitly opted into `minus` Reveal AND neither has a hard limit or blocking mark on the topic. | **Productive divergence with mutual openness:** `rec.debateIntensity > T_m`, `rec.agreement < 0` (genuinely different stances), AND **both** participants have non-zero receptivity (`straightReceptivity` or `deliberative > 0`, no red-line block). | **Critical privacy rule:** `minus` MUST NOT reveal unilateral strong views against an unrated/apathetic partner, and MUST NEVER reveal red lines or hard limits. Both parties must explicitly consent to `minus` Reveal. |
| **`full_arc`** | Union of consented `cross` + `straight` (+ `minus` only if explicitly opted in). | Union of `straight` (common ground) + `cross` (deliberative bridge) + gated `minus` (open divergence). | Never silently broadens a `cross`-only Reveal consent into `minus`. |

### Multi-Party (`3–6` Profiles) Generalization
- Reuse `sxMultiMatchData` semantics:
  - **Strict unanimous mode** (current `sxBlindFilter` default for small groups): every participant must satisfy the operation predicate (or for `cross`, a valid directed cycle/pairing covers every participant without any blocker).
  - **Pairwise-eligible mode** (recommended option for 3–6 Indaba circles): reveal a topic to the circle if **at least one pair** matches under the chosen operation AND **zero participants** hold a blocking mark / hard limit on that topic (preserving veto privacy: a vetoed topic simply does not appear, without naming who vetoed it!). **Mandatory disclosure (YoBiche privacy review):** state explicitly in the UI that in a 3+ person Reveal, a shown topic lets every member infer at least one pair matched (even if that member did not personally match).

---

## 4. Protocol & Threat-Model Matrix: What CAN and CANNOT Be Guaranteed

Honesty about cryptographic vs. display-level guarantees is mandatory:

| Transport / Protocol | True Confidentiality Against Curious Recipient? | Probing Resistance | Metadata Leakage | Offline / Static Support | Honest User-Facing Guarantee |
|---|---|---|---|---|---|
| **A. Static 1-way File / QR / Sync Card** (current architecture) | **NO.** The file carries all Veil-cleared ratings in plaintext. A recipient can open JSON in a text editor or import solo to see every un-Veiled topic. | None (recipient has full Veil-cleared set locally). | Exact rated-topic count visible in payload. | Full (100% offline, asynchronous). | **"Local Reveal view (honor-system filter — file still contains your Veil-cleared ratings; use Veil to truly exclude topics)."** |
| **B. Two-step Static File / QR Exchange** (Alice sends topic list → Bob filters & exports) | **Weak / asymmetric.** Step 1 leaks Alice's full Veil-cleared topic list (and directions if Bow-tie!) to Bob before any match is confirmed. | Poor (Bob can forge a maximal Step-1 list). | Full Step-1 topic set exposed. | Offline async, clumsy 2-turn UX. | **Not recommended** — high friction for weak security; strictly inferior to ECDH-PSI. |
| **C. Interactive 2-Party ECDH-PSI** (over BLE Live Sync [D022] or WebRTC / short-lived relay) | **YES (honest-but-curious peer).** Each party hashes canonical operation-bucket tokens (`H(op \|\| topicId \|\| roleBucket)^a`), exchanges blinded points, double-blinds (`^ab`), and intersects. Non-matching topics are **never transmitted in the clear**. | **High when hardened:** require (1) commitment bound to the **exact token set exchanged** (or deterministically derived from the committed snapshot) before exchange, (2) one-shot session nonce / SAS verification, (3) bucketed thresholds (not continuous scores), (4) rate-limit re-runs with same peer. | Leaks **cardinality** of each party's Veil-cleared token set unless padded to fixed buckets (e.g., multiples of 32 dummy tokens — hides exact count, leaks only the bucket). | **100% offline over BLE** (local-first, zero server!); also works over peer-to-peer WebRTC. | **"Private Reveal (cryptographic match — non-matching topics never leave your device)."** |
| **D. 3–6 Party Ephemeral-RAM Host / Trusted Intermediary** (aligns with D022 Careful Confer Option A) | **Against non-host peers: YES.** **Against the host phone/server: NO** (host holds Veil-cleared snapshots in ephemeral RAM to compute multi-party intersection and discards immediately after). | High via **committed-snapshot rounds** (every peer commits hash before revealing to host, preventing adaptive probing). | Host sees full Veil-cleared set during computation; peers see only revealed result. | Offline over local BLE host phone (no cloud server needed). | **"Circle Reveal via host device (host holds Veil-cleared ratings in temporary memory during matching; peers see only the shared result)."** |

### Why D022 (BLE Careful Confer Option A) Solves True Reveal Cleanly
Because the owner has now approved **D022** (`CHATTERINE-2026-12-04-BLE-OWNER-RULINGS`: two-phone discrete **ECDH-PSI** + 3–6 phone disclosed ephemeral-RAM host with committed-snapshot rounds), FlexCapades does **not** need a central profile-holding server to deliver cryptographic Reveal!

#### Concrete ECDH-PSI Token Encoding for Operation-Aware Reveal (2-Party)
To make Bow-tie (`cross`), Common Ground (`straight`), and gated `minus` work over standard discrete ECDH-PSI without leaking raw scores (and bind the pre-exchange commitment directly to the **exact token set** exchanged, or derive tokens deterministically from the committed snapshot, so a peer cannot commit one profile and transmit a probing token set):
- **Sexcapades `cross` (Bow-tie) — Normative Two-Namespace Scheme (`I2R` / `R2I`):**
  - Never use a single shared token name for both directions (that would reintroduce the Dom+Dom false positive cryptographically).
  - Instead, assign Initiator (`I`) and Responder (`R`) deterministically by lexicographic sort of the ephemeral session public keys (`pubA < pubB`), creating two disjoint unidirectional namespaces per topic (`I2R|tid` for Initiator-gives / Responder-receives, and `R2I|tid` for Responder-gives / Initiator-receives):
    - If `pubA < pubB`: Alice (`I`) inserts `I2R|tid` when `A.give >= T` (and no blocker) and `R2I|tid` when `A.receive >= T`; Bob (`R`) inserts `I2R|tid` when `B.receive >= T` and `R2I|tid` when `B.give >= T`.
    - Intersection `Set(Alice) ∩ Set(Bob)` yields **exact, directional Bow-tie matches** — two pure-giving Doms (`Alice` inserts `I2R|tid`; `Bob` inserts `R2I|tid`) have **ZERO intersection**!
- **Stance skins `straight`:**
  - For each topic with established advocacy on pole `p` (`≥ T`, no red-line): both parties insert `straight|tid|pole_p`. Intersection = shared pole commitment!
- **Stance skins `cross` (deliberative):**
  - Same `pubA < pubB` directional trick: `I2R_delib|tid|pole_p` (Initiator advocates `p` ∧ Responder is receptive to `p`), `R2I_delib|tid|pole_p` (Responder advocates `p` ∧ Initiator is receptive to `p`).
- **Gated `minus` (productive divergence):**
  - Only when both opt in to `minus`: for ordered pole pairs `(p_i, p_j)` with `p_i ≠ p_j`, Initiator inserts `minus|tid|p_i|p_j` iff Initiator strongly advocates `p_i` AND is open/receptive to `p_j`; Responder inserts `minus|tid|p_i|p_j` iff Responder strongly advocates `p_j` AND is open/receptive to `p_i`.
  - Intersection reveals **ONLY mutually receptive, strongly held disagreements**—zero unilateral leakage, zero red-line leakage!
- **Cardinality padding:** Pad each party's token set with random dummy elements to the next bucket boundary (e.g., multiples of 32) — hides the exact count (leaks only the bucket) so a peer cannot infer how many topics were rated or Veiled.

---

## 5. UX, Honest Labeling & Phased Rollout Sequence

### Naming & Separation (`CHATTERINE-2026-12-04-REVEAL-NAMING`)
Replace the overloaded word "Blind" across all skins (including Sexcapades) with clear, honest labels:
1. **Veil** — *"Exclude from sharing"* (unilateral sender-side strip, already live).
2. **Reveal (Local Filter)** — Replaces map Blind toggle (`Rt`) and static-file `blind: true` import filter, with a mandatory 1-line honesty disclosure when exporting a static file:
   > *"Reveal (file filter): asks the recipient's app to show only matching topics for the selected operation. Because this is a static file, your Veil-cleared ratings are still inside the file—use Veil to exclude topics completely."*
3. **Reveal (Private Match — Interactive)** — Used once D022 BLE / interactive ECDH-PSI lands:
   > *"Private Reveal: non-matching topics never leave your device."*

### Recommended Implementation Sequence (No Code Authorized Yet)
- **Phase R1 — Local Reveal Engine & Bug Fixes (Zero new protocol, low risk):**
  1. Fix the **1-on-1 import bug** (`06c1-profile-ingest.js:1162` & `05b1a-sync-metrics.js:777`: trigger Reveal filter when `s.length >= 1` existing profile is selected, not `>= 2`).
  2. Fix **Sexcapades Bow-tie (`cross`) complementarity** in `sxBlindFilter` by delegating to `sxPairCompute` (`05b1b-pair-compute.js`) instead of `give >= 36 || receive >= 36`.
  3. Generalize local Reveal across operations (`cross`, `straight`, gated `minus`, `full_arc`) and across **all stance skins** (`advocacy`/`receptivity`/`poles`).
  4. Rename user-facing UI copy to **Reveal** with the honest static-file disclosure (keeping internal `blind` JSON key backward-compatible so older `.CapadesIO` / QR codes keep working!).
- **Phase R2 — Cryptographic Reveal (Integrated with D022 BLE Stage 2 Careful Confer):**
  1. Implement the `pubA < pubB` directional ECDH-PSI token sets above for 2-party `cross`, `straight`, and opt-in `minus`, with cardinality padding and committed snapshots.
  2. Implement 3–6 party ephemeral-RAM host Reveal with explicit host-visibility disclosure and committed snapshots.
  3. Graceful fallback: iOS Safari / non-BLE devices cleanly fall back to Phase R1 static Reveal (with honest disclosure) or WebRTC/QR when available.

---

## 6. Regression Test Plan (Before Any Future Merge)

A future `tests/reveal-filter.test.cjs` suite should verify:
1. **Bow-tie (`cross`) complementarity (Sexcapades):** Dom+Dom (`give +90, recv -80` × `give +90, recv -80`) produces **0 revealed topics** in `cross`; Dom+Sub (`give +90` × `recv +80`) reveals the topic with direction.
2. **1-on-1 Reveal import:** Importing a Reveal-flagged profile when exactly **1** local profile is selected triggers filtering (does NOT fall back to full unblinded load).
3. **Operation fidelity (Sexcapades + Polis/Oikos stance skins):**
   - `straight` reveals same-direction / shared-pole topics and hides pure `cross` complements.
   - `cross` reveals complementary/deliberative bridges and hides non-complementary topics.
   - `minus` reveals ONLY mutually engaged, mutually open disagreements and hides unilateral strong stances + hides all hard limits / red lines.
   - `full_arc` respects explicit `minus` consent.
4. **Veil precedence:** A Veiled topic NEVER enters Reveal serialization or Reveal output under any operation.
5. **Backward compatibility:** Legacy `blind: true` `.CapadesIO` files and `k: 1` QR codes still parse cleanly as Reveal-flagged imports.
6. **Phase R2 crypto canary tests:** ECDH-PSI token set padding hides exact count; non-matching topic IDs never appear in wire trace; mismatched SAS aborts with zero revealed tokens.

---

## 7. Owner Decisions Needed Before Any Implementation

1. **Approve Phase R1 (local Reveal engine fix & rename) independently of BLE?** Fixes the live 1-on-1 blind bug and Dom+Dom Bow-tie bug, generalizes Reveal to stance skins and operations, renames UI to **Reveal** with honest static-file disclosure, and keeps legacy `blind: true` file compatibility.
2. **Default Reveal operation on Sexcapades vs. stance skins:** Confirm `cross` (Bow-tie) as default Reveal operation on Sexcapades, and `straight` (Common Ground) or active Encounter operation on stance skins.
3. **Circle Minus (`minus`) Reveal consent:** Confirm that `minus` Reveal requires **explicit mutual opt-in** (never silently bundled into a default Reveal export) and **never reveals hard limits or red lines**.
4. **Static-file honesty posture:** Confirm keeping static-file Reveal available with the explicit honor-system disclosure line (for offline/iOS compatibility), rather than disabling static-file Reveal until cryptographic ECDH-PSI lands.
5. **Group (`3–6`) Reveal rule:** For circles of 3–6, prefer **pairwise-eligible with zero-blocker veto** (surfaces a topic if at least one pair matches and nobody has a limit/red-line) or **strict unanimous** (every member must match)?

---

*Filed by Gemineigh (Gemini), 2026-12-04 — Research only; no code modified.*
