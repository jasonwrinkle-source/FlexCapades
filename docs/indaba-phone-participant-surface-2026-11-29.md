# Indaba — The Phone as a First-Class Participant Surface

Date: 2026-11-29. Investigation and flow proposals, per Jason's direction: phone-view ratings are a first-class participant interaction, not a fallback. The final UI is **not** prescribed here — this document shows how the existing interface, topic geometry, and session prompts fit together, what can be reused, and proposes concrete flows for Jason to react to.

## 1. One session model, two surfaces

Phone and watch are alternative interaction surfaces over the same underlying model: same session, same prompt (with the same `<PID>`), same topic, same flank, same per-pole rating values, same records. The host treats responses consistently regardless of surface:

- A prompt is issued to a *participant*, and delivered to whichever surface that participant is using. Prompt identity, timeout, late, and unanswered semantics are the engineering plan's §1 contract, unchanged.
- A commit from a phone carries the same identity as a watch `RATE` (session, participant, prompt id, per-pole values for one flank). The transport differs (web channel to the host's session layer, not BLE), the record doesn't.
- **Receipt semantics are identical.** The watch gets `RCV`; the phone gets the same fact rendered: *Recorded* — the host has written the rating to the participant's record. Until that confirmation returns, the phone client retains the commit and retries, exactly as the watch outbox does. The participant on either surface can always answer the question "did the room get my rating?" with certainty.

The surfaces differ in capability, honestly: the watch is compact and discreet — glanceable, hands-busy-friendly, socially quiet. The phone is rich: it can show the question, explain the poles, stage a multi-pole rating across screens, and let the participant review before committing. The design uses each for what it is.

## 2. What exists today (verified in the app code)

- **Topic geometry is data-driven.** `sxWidgetConfig` (02i2) resolves every topic to a widget shape — single-pole, switchbox, triad/simplex, tetrad/diamond, radar up to 8 poles — with the pole keys and display labels, per skin via the skin widget registry. A session prompt names a topic and flank; the geometry follows from data the app already has.
- **A two-flank rating widget already exists.** The Hot List widget popup (`sxOpenHotListWidgetPopup`, 03f) renders a topic's widget with an explicit **advocacy / receptivity mode toggle** — separate wraps per flank, per-pole receptivity sliders with intensity colouring, and the mode carried on the widget root. The conceptual core of the session passes (same topic, two flanks, independently rated) is already built and working in the app's own idiom.
- **The spatial widgets exist.** Triad/simplex puck placement with barycentric conversion (`sxPointToBarycentric`, 06-2/03f1a), polygon/radar widgets (03f/03f1), ring and switchbox forms — the same geometries the watch's W1–W8 mirror.
- **Context content exists per topic.** The placard (03e1) carries the topic's about text; every pole has a hovertip; topic descriptions ship as data (02i1); and the Scribe's research hook (`sxTopicResearchText`) proves a per-topic explanatory text lookup already works. A phone prompt can show the question, pole descriptions, and a "more context" drawer from existing data.
- **What does not exist:** any session layer. There is no prompt inbox, no host→participant channel, no join flow in code (the QR join is ruled, not built), and the app shell is desktop-first — the test fleet exercises desktop and tablet viewports; there is no phone-specific rating flow. The phone surface is a new view built from existing parts, not a reskin of an existing mobile UI, because there isn't one.

## 3. Reuse inventory

| Piece | Verdict |
|---|---|
| Topic geometry + pole keys/labels (`sxWidgetConfig`, skin widget registry) | **Reuse as-is** — the prompt's widget is resolved from the same data on phone, watch, and host |
| Rating model (per-pole advocacy + receptivity, intensity derivation) | **Reuse as-is** — one model, both surfaces |
| Hot List popup's flank-mode pattern (separate advocacy/receptivity wraps, per-pole sliders) | **Reuse the pattern** — it is the proof the two-pass interaction works in this codebase |
| Barycentric/puck math + polygon widget rendering | **Reuse as components** inside the geometry-first flow (§4B), sized for touch |
| Placard about text, hovertips, topic descriptions, research text | **Reuse as content** for the prompt card and context drawer |
| Profile payload shape | **Reuse** for the participant record export (implementation plan §1.3) |
| Prompt delivery, session roster, receipt state, commit retry | **Build new** — the session layer (engineering plan Stages 2/4); shared by both surfaces |
| Phone participant view (prompt card, staged rating, review, confirmation) | **Build new** — §4's flows |

## 4. Proposed interaction flows

All three share the same skeleton: **prompt arrives → rate (one flank, one topic) → review → deliberate commit → recorded confirmation.** They differ in how the rating step is worked. Each prompt is committed separately — an advocacy pass and a receptivity pass are two prompts, two commits, two receipts, matching the contract.

### Flow A — Guided Poles (progressive disclosure; proposed default)

1. **Prompt card:** the topic question in full, the flank framed in plain words ("Where do you stand?" for advocacy; "How open are you to each of these?" for receptivity), pole count and a time hint. One action: *Begin*.
2. **One pole at a time:** pole name, its description/hovertip text, and a large rating control (slider or stepped scale in the topic's own range). Progress dots show pole n of N; back is free. Nothing else competes for the screen.
3. **Review:** all poles listed with their values, tap any to revisit it. Then a deliberate commit action — a distinct button, not a side effect of finishing the last pole.
4. **Confirmation:** *Recorded* with the prompt reference, or *Sending… / Will retry* states if the channel drops — the outbox contract in UI form.

Works identically for 1 pole and 8 poles, for rings and radars, because it never tries to draw the geometry. This is the flow that cannot crowd.

### Flow B — Geometry-First (spatial; proposed alternate for simplex/radar topics)

1. Prompt card as in A.
2. **The topic's own widget, phone-sized:** drag the puck on the triad, or pull the radar's vertices — the existing widget machinery (§2) with touch targets enlarged. Values update live as a numeric strip beneath.
3. Review strip → commit → confirmation, as in A.

Best where the geometry *is* the meaning (a triad's trade-off is felt spatially in a way three sliders don't reproduce). Weakest for 7–8 pole radars on a small screen — which is why it is an alternate view the participant can choose per prompt, not the default.

### Flow C — Two-Pass Journey (session-level; a wrapper, not a rival)

The session's shape across prompts, for a topic visited twice:

1. Advocacy pass via A or B → commit → receipt.
2. **Interstitial:** "That's where you stand. Now the other question —" with the participant's advocacy values shown ghosted for reference during the receptivity pass (they are rating openness *to positions*, including their own; seeing their stance while rating receptivity is context, not a shortcut — the values remain independent and separately entered).
3. Receptivity pass → commit → receipt.

Flow C is really a rule about sequencing and the interstitial, and it composes with A or B rather than replacing them.

**Recommendation:** build A as the spine (it covers every geometry and every screen), offer B as a per-prompt alternate where the topic's geometry is spatial (triad, radar), and adopt C's interstitial as the standard transition between passes. All three are proposals for Jason's reaction, not a prescribed UI.

## 5. Boundaries and open questions

- The phone surface adds **no** protocol surface: prompts, commits, and receipts are the host session layer's, and GibberLink is untouched by it. (The phone is not a GibberLink device; it speaks to the host, not to the room's transports.)
- Identity: the phone participant joins under the session's rules (QR join, roster cap, session key for the record) — whether they also link their own profile is the opt-in question already settled in the implementation plan §1.3.
- Open for later: behaviour when a phone loses connectivity mid-session beyond the retry contract (rejoin by QR? by roster tap?); whether a participant may switch surfaces mid-session (start on phone, continue on watch) — the prompt-identity model permits it, but it is a Stage 4 decision, not an assumption; accessibility pass on Flow A's controls.
