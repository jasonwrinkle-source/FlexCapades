# Shared-Ecosystem BYOK: Architecture Comparison

**Stage:** architecture comparison (stage 2 of the shared-ecosystem BYOK investigation, FlexCapades inbox CHATGPT-2026-11-30-BYOK-001).
**Date:** 2026-11-30.
**Author:** YoBiche (subagent — comparison stage).
**Groundwork this builds on:** `~/workspace/your_files/byok-current-architecture-2026-11-30.md` (32 KB, 36 file:line citations). I did not re-inspect the code from scratch; all code claims below cite that report (as "Groundwork §n") unless stated otherwise.
**Scope:** compare viable secure architectures for sharing BYOK AI-provider configuration **once** across capades.io, flex.capades.io, sex.capades.io, bit.capades.io, indaba.capades.io, meta-indaba.capades.io, discourse.capades.io, and future trusted subdomains — without mandatory accounts and without centrally funded AI usage. No code changes, commits, or PRs were made.

**Sources relied on (in addition to the groundwork report):**
- `~/workspace/FlexCapades/docs/collaboration/FOUNDATION.md` (canonical, D001) — cited as "FOUNDATION §n".
- `https://github.com/jasonwrinkle-source/capades-skins/blob/main/characters/ensemble/DEVELOPMENT.md` (Ensemble development brief, 2026-11-30) — cited as "DEVELOPMENT.md". Fetched 2026-12-01. Note: the brief does **not** literally contain the phrases "authored experience worth visiting without keys" or "no configuration interruption at entry". Its own words are "experience before belonging" and "no account required" (DEVELOPMENT.md, "Public experience"). I treat "no configuration interruption at entry" as the design rule those words imply for AI configuration (a key dialog blocking first entry would contradict "experience before belonging"), and I say so where I rely on it rather than quoting it as the brief's text.

---

## 0. The constraints the comparison is judged against

These are not my preferences; they come from the assignment and the two philosophy documents. Any architecture that violates one is out, however convenient.

1. **Configure once.** The user configures AI providers once; it works across all trusted subdomains. (Assignment objective.)
2. **No mandatory accounts.** No sign-in, no account, no longitudinal record is required to participate. FOUNDATION §3: "a person can participate fully without creating a longitudinal record"; "a participant's history of ratings is theirs to control". FOUNDATION §6: "no compulsory personal disclosure: a person may participate fully without explaining their reasons or their history". DEVELOPMENT.md: "no account required".
3. **No centrally funded AI usage.** The user pays through their own provider key. Nothing in the architecture may create a path where the project pays for a user's generations. (Assignment objective.)
4. **The authored experience is not gated by keys.** The Ensemble openings, conversations, rating widgets, and episodes must be worth visiting **without** keys; AI deepens the experience, it does not make it possible. DEVELOPMENT.md: "experience before belonging"; "Opening real rating widget from curated rotating question pool, session-aware sequencing, anonymous local progress and optional revisit; ratings contribute to actual Meta-Indaba profile, no account required". FOUNDATION §8: Scribe "creates preparatory work for an indaba, not a transcript of one" and "narrates an indaba dialogue so participants can listen and reconsider" — the AI output is preparatory/illustrative, not the deliberation itself. FOUNDATION §6: "The early priority is participation in any audience and format, not engineered cohort continuity." Consequence: **any architecture that shows a key dialog (or blocks AI features behind a configuration step) on first entry to a new subdomain fails the "no configuration interruption at entry" rule** — unless the key is already configured, in which case there is nothing to interrupt. The interruption is only acceptable as a one-time, user-initiated act on a dedicated configuration surface, never as a gate on arriving at a subdomain.
5. **Keys are bearer credentials.** A Gemini/Grok/OpenAI API key is usable from any origin once stolen (Google keys can carry HTTP-referrer and API restrictions if the user sets them; the app does not set them and cannot assume they exist). So the primary security goal is **preventing key theft**, not merely restricting where the key is stored. A secondary goal is **limiting abuse** (a compromised origin spending the user's quota).
6. **The site is static.** Hosting is static files on Hostinger; there is no application server today. An architecture that needs a server is a new hosting commitment, not a code change. Prefer client-side solutions.
7. **Subdomains share one codebase.** "One shared folder serves every capades.io host" (Groundwork §4). A code-level compromise (a malicious commit, a supply-chain issue in the shared bundle) affects **all** subdomains at once. Per-origin isolation therefore protects against a *subdomain-specific* injection (e.g. a skin-specific XSS), but **not** against a shared-code compromise. Any architecture's security claim must be stated against both threats, not just the first.

---

## 1. The factual baseline (from the groundwork report)

These are the facts the comparison assumes. Full citations are in the groundwork report; I summarise only what the evaluation turns on.

- **Keys:** three plaintext `localStorage` keys, one per provider (`sx_gemini_byok_api_key`, `sx_grok_byok_api_key`, `sx_openai_byok_api_key`). No encryption. (Groundwork §1.)
- **One key form:** the app-wide dialog `#aiKeyDialog` is the only place a key can be written or cleared. Per-panel key inputs are gone from the HTML (dead JS references). (Groundwork §1.)
- **Provider choice is NOT persisted; model choice is NOT persisted** (except the narration TTS model/speed/cast). Every panel resets to Gemini on reload. The **key** is shared app-wide and persistent per provider; the **provider/model choice** is per-panel and ephemeral. (Groundwork §2, §7.)
- **Nothing is shared across subdomains.** No `postMessage` of keys, no shared cookies for keys, no shared IndexedDB, no server-side key store. Each subdomain is a separate origin with separate `localStorage`, IndexedDB, service worker, and cache. (Groundwork §3, §4.)
- **The only `postMessage` listener** opens Scene Sentinel and does **not** check `ev.origin`. (Groundwork §4.)
- **The only cookie** is `sexcapades_age_verified=1` (1-year, Path=/, SameSite=Lax, Secure; `Domain` set only on legacy `sexcapades.io`, otherwise host-only). No key is ever in a cookie. (Groundwork §4, §8.)
- **Profiles are per-origin** (localStorage v5) and move only by explicit user action: export file, QR / sync-card, `#share=` link. There is no automatic cross-subdomain profile sync and no server-side profile store. Analytics UUID is also per-origin. (Groundwork §5.)
- **Narration always uses the Gemini key**, even when text generation uses Grok or OpenAI. (Groundwork §7.)
- **Gemini key travels in the URL** (`?key=`) on every call; Grok/OpenAI use `Authorization: Bearer`. No key in logs, analytics, exports, or cookies. (Groundwork §8.)
- **Firebase hardcoded-key path:** `app/js/firebase-ai-init.js` hardcodes a Firebase API key + project (`sexcapades-8adb4`) and a hardcoded `gemini-1.5-flash` Vertex AI model, exposes `window.SexcapadesGemini`, is loaded on **every** app boot, and has **no callers** in the app source. If called, usage bills the Firebase project. Whether it is intentionally dormant, legacy, or invoked from outside the app source is **not established**. (Groundwork §6, §9.)
- **Service worker** skips cross-origin requests (provider API calls are never cached by it). (Groundwork §4.)
- **Patreon OAuth** is per-subdomain by construction (redirect URIs must be added per skin subdomain); the token lives in `sessionStorage`. (Groundwork §4.)

---

## 2. Comparison table

| Dimension | A. Per-origin keys (today) | B. Trusted-origin AI broker (client-side iframe) | C1. `Domain=.capades.io` cookie | C2. Apex iframe as key store (capades.io) | D. User-driven export/import (file / QR / sync-card) |
|---|---|---|---|---|---|
| **Meets "configure once"?** | No — once per subdomain | **Yes** — once on the broker | Yes (if it worked) | Yes — once on the apex | No — once per subdomain, by hand |
| **Key theft if one skin subdomain is XSS-compromised** | Key(s) stored on that origin are stolen | **Keys are NOT stolen** (not on that origin); quota can be abused | **Worst** — the cookie is readable by JS on *every* subdomain, so a compromise of *any* one exposes the key | Keys are NOT stolen from a sibling subdomain (same as B) | Key is stolen only if the compromised origin already holds an imported copy; the bundle file/QR is a separate copy that can be lost/leaked |
| **Key theft if the shared codebase is compromised** | All keys (every origin the user visits) | All keys (the broker runs code too — **unless the broker is a separate minimal codebase**) | All keys | All keys | All keys on origins the user imported to |
| **Key theft if the key-holding origin itself is compromised** | That origin's keys | **All keys** (single point of failure) | All keys (every subdomain can read it) | All keys (the apex is a full app origin — large attack surface) | Only the copies that exist |
| **Abuse without theft (compromised client spends quota)** | Yes (it has the key) | Yes (confused deputy — it can call the broker) | Yes (it has the key) | Yes (same as B) | Yes (if it holds an imported copy) |
| **Cross-origin messaging** | None needed | postMessage both ways; **origin checks mandatory on both sides** | None (cookie is automatic) | postMessage; origin checks mandatory | None (user carries the data) |
| **Keys in URLs / logs / cookies** | Gemini `?key=` (URL) — unchanged; no key in logs/cookies | Same Gemini `?key=` on the broker→provider leg (fix separately, §7); keys never in postMessage payloads, never in cookies | **Key in a cookie** — sent to the Hostinger server on every request (server logs); readable by JS on all subdomains | Same as B | Key in the bundle file / QR (visible on screen; a plaintext file can be left on a shared machine); **must never be put in a URL** |
| **Persistence / revocation** | Per-origin localStorage; clear on one origin does not clear others; revoke at provider console | One place (the broker); clear/replace there takes effect everywhere; revoke at provider console | One cookie; clear it once (but the server may have logged it; and clearing must be done on a page that can write the cookie) | One place (the apex); same as B | Per-origin copies + the bundle; must clear each origin separately AND delete/rotate the bundle — worst revocation story |
| **First visit to a new subdomain** | **Configuration interruption** (must open the dialog and paste the key) before AI works | **No interruption** (if the broker already has the key); if no key exists anywhere, a one-time configure affordance (never a gate on the authored experience) | No interruption (if the cookie exists) | No interruption (if the apex has the key) | **Configuration interruption** (export on the old subdomain, import on the new one — a multi-step flow) |
| **Provider / model choice shared?** | No — not even persisted within an origin (resets to Gemini on reload) | **Yes** — the broker stores the choice alongside the keys | Only if the choice is also put in the cookie (more data in a cookie) | Yes — same as B | Only if the bundle carries it (and the user re-imports on every change) |
| **Who pays** | User (own key) | User (own key, via the broker) | User | User | User |
| **Centrally funded usage?** | No | No (the broker is a static page; it calls the provider with the *user's* key) | No | No | No |
| **Maintenance / new subdomain** | Zero; a new subdomain just has no key until the user enters one | New origin (ai.capades.io) to harden and maintain; a new subdomain needs an allowlist entry (explicit list) or works automatically (suffix rule) — see decision 5 | Zero code, but the cookie must be set/managed; a new subdomain reads it automatically | No new origin, but the apex is a full app (large surface) | New export/import UI; a new subdomain needs a manual import |
| **Single point of failure for AI** | None (each origin independent) | **The broker origin** — if ai.capades.io is down/unreachable, AI fails everywhere (authored experience still works; per-origin fallback keys can cover it) | The cookie (if cleared/blocked, AI fails everywhere) | The apex origin | None (each origin independent once imported) |
| **Authored experience gated?** | No (AI just doesn't work until a key is entered) | **No** (no key anywhere → a configure prompt, never a block) | No | No | No (but AI on a new subdomain is gated behind the export/import flow) |
| **Verdict** | Baseline — fails the objective | **Recommended (primary)** | **Rejected — not viable/safe** | Viable but strictly worse than B (no hardening advantage) | Viable only as a fallback / manual migration path |

---

## 3. Architecture A — Per-origin keys as today (the baseline)

**What it is:** exactly what the groundwork report describes. Each subdomain keeps its own three plaintext `localStorage` keys. Nothing is shared. (Groundwork §1, §3, §4.)

**Security.** The strongest property is isolation *between* subdomains: a subdomain-specific XSS can only steal the keys stored on *that* origin (same-origin policy). That property is real but narrower than it looks, for two reasons. First, the keys are bearer tokens: once stolen from any one origin, the attacker can use the key from their own machine — the per-origin storage limits *where* the key can be stolen from, not what a stolen key is worth. If the user enters the same Gemini key on three subdomains, a compromise of any one of them yields the key. Second, all subdomains share one codebase (constraint 7): a code-level compromise affects every origin the user visits, so per-origin isolation does not protect against the shared-code threat at all. There is no cross-origin messaging, so there is no postMessage attack surface to get wrong — which is a genuine advantage (the current code's one `message` listener does not check `ev.origin`, Groundwork §4, and that pattern must not be copied anywhere). Persistence is per-origin localStorage, indefinite until cleared; clearing on one origin does not clear the others, and revocation is only at the provider console (Groundwork §1, §8). Keys never appear in cookies, logs, analytics, or exports (Groundwork §8) — but the Gemini key is in the URL (`?key=`) on every call (Groundwork §8; see §7).

**Usability.** This is where A fails the assignment. The user must enter the key on **each** subdomain — a configuration interruption on first entry to every new subdomain, which contradicts the "no configuration interruption at entry" rule. It is also worse than "once per subdomain": the provider choice is not persisted at all, so even within one origin the user re-selects the provider (and model) every session, and it resets to Gemini on reload (Groundwork §2). Replacement/removal must be repeated on every origin. A missing key means the AI panels show their status line and the user must open the dialog — which is honest, but it is a repeated interruption.

**Cost.** The user pays via their own key. No central funding. Good.

**Maintenance.** Zero additional code or hosting. A new subdomain needs nothing — it simply has no key until the user enters one. Failure modes are user-side: forgetting which subdomains hold a key, and rotating a key N times (once per subdomain) after a compromise.

**Authored experience.** Fully preserved — nothing about visiting requires a key. But A does not meet the assignment's objective ("configure once"), so it cannot be the recommendation. It is the baseline and the fallback.

---

## 4. Architecture B — A dedicated trusted-origin AI broker (RECOMMENDED)

**What it is.** One trusted origin — e.g. `ai.capades.io` — holds the keys and performs provider calls for the other subdomains. Concretely, the recommended form is a **client-side broker**: a minimal static page on `ai.capades.io` that the client subdomains embed as a hidden iframe. The broker page's JavaScript reads the keys from *its own* origin's `localStorage`, calls the provider API directly from the browser, and returns only the *result* (never a key) to the calling subdomain via `postMessage`. The client subdomains never hold keys (except as a fallback — see §6, Phase 2). Key management (add / replace / remove / usage log) happens on the broker origin itself, on a small dedicated page.

A **server-side variant** (a server on `ai.capades.io` that holds keys and proxies provider calls) is *not* recommended: it would put user keys in server custody (a credential store the project would have to secure, back up, and answer for), it needs a server the project does not have, and it concentrates keys in a place the user cannot inspect or clear by clearing browser storage. If a server broker is ever wanted, it is a separate proposal with its own trust and custody analysis — not this architecture.

**Security.**
- **XSS / key theft.** The broker is the single place keys live, so it is the single high-value target. That is both the risk and the point: instead of keys living on *every* origin the user configures (each running the full app, with skins, user content, and third-party-adjacent code), they live on **one** origin that can be made minimal — a small static page, no skins, no user-generated content, no third-party scripts, a strict Content-Security-Policy, and a separately audited codebase. The security win is real **only if the broker is genuinely minimal and does not share the app's code**. If the broker is served from the same repo/pipeline and shares the app bundle, the win evaporates (a shared-code compromise would hit the broker too — constraint 7). The broker must be a separate, small codebase with its own review.
- **Compromised-subdomain blast radius.** This is B's decisive advantage over A. If a skin subdomain is XSS-compromised, the attacker **cannot steal the keys** — they are not on that origin, and the broker never returns them. What the attacker *can* do is **abuse** the broker: send prompts through it and get generations, spending the user's quota, and (if the prompt contains the victim's profile data) cause that data to be sent to the provider. Two honest qualifications. First, the quota-abuse (confused deputy) is inherent: an origin allowlist does **not** stop it, because the attacker is on an *allowed* origin — allowlisting stops third-party sites, not a compromised sibling. Mitigations (see below) are rate limiting per origin, a one-time per-origin user confirmation, and a usage log the user can review. Second, the profile-data point is **not made worse by the broker**: a compromised subdomain today already holds the victim's profiles in its own `localStorage` and (today) the key too, so it can already exfiltrate profile data to an attacker server directly. The broker protects the *key*; it does not and cannot protect profile data from an XSS on the origin that holds that data. Profile protection is a separate concern (§8).
- **Cross-origin messaging.** `postMessage` in both directions, with **origin checks mandatory on both sides**. The broker must verify `event.origin` against an explicit allowlist (or a strict suffix rule — see decision 5), and must reject any message from an origin not on it, including lookalikes (`evil-capades.io`, `capades.io.evil.com`, `capades.io` with a trailing dot or different case). The client must verify the response came from the broker origin (not an impersonating frame). The existing code's `message` listener does not check `ev.origin` (Groundwork §4) — that pattern must not be reused. The protocol must carry a request ID (to correlate responses and prevent replay confusion), and **keys must never appear in a message payload** — the broker never sends a key, and the client never sends a key except during an explicit, user-initiated migration (Phase 2, §6), where the key transits the client origin once (the same exposure as today).
- **Persistence.** Keys live only on the broker origin (its `localStorage`), indefinitely until the user removes them there. Clearing/replacing on the broker takes effect everywhere immediately — the revocation story is one place, not N. Server-side revocation is still at the provider console (the app cannot revoke a provider key). The broker page should show which providers are configured and a usage log (origin, time, provider/model — **no prompt content**, so the log does not become a store of user content).
- **Trust boundaries.** The broker is trusted with the keys and with calling providers. Client subdomains are trusted only to *request* generations, not to see keys. Provider APIs are trusted with keys and prompts (as today). The user's browser enforces the boundary (same-origin policy). If the broker origin is compromised, all keys are exposed — that is the accepted single-point-of-failure for key theft, traded against the removal of keys from N app origins.
- **Keys in URLs / logs.** The broker→provider leg is the same as today's client→provider leg, so the Gemini `?key=` exposure persists until the header change (§7) is made. The broker must not log keys, must not include keys in error messages, and must not send analytics containing keys. Because the broker is client-side (a static page), there are no server logs to leak keys into — another reason to prefer the client-side form over a server broker.
- **Key entry.** The most secure form is: keys are entered **only on the broker origin** (the user visits `ai.capades.io`, or a popup to it), so a key is never typed into a client subdomain and never transits a client origin's JavaScript. That is the recommendation, but it is a usability trade-off (decision 3): entering a key on a client subdomain is more convenient, but at entry time the key is exposed to that origin's XSS — the same exposure as today. The broker does not make entry-time exposure worse, but it only eliminates it if entry is broker-only.

**Usability.** This is the architecture that meets the objective. First visit to a new subdomain: **no configuration interruption**, provided the broker already holds a key — the client simply uses the broker. If no key exists anywhere, the AI panels show a configure affordance (a button that opens the broker key page); the authored experience is never blocked. Provider and model choice can be stored on the broker alongside the keys, so the choice is shared across subdomains — which also **fixes the groundwork's "provider choice is not persisted" gap** (Groundwork §2). Replacement/removal is one place, effective everywhere. A missing key is a single, clear state ("no key configured on the broker") rather than N per-origin states.

**Cost.** The user pays through their own key — the broker calls the provider with the *user's* key, so there is no centrally funded usage. The broker origin itself is a static page on existing hosting (negligible cost, same Hostinger static hosting). No server, no per-call cost to the project.

**Maintenance.** New: a minimal origin (`ai.capades.io`) with a small broker page and a client library, both to be kept minimal and audited. A new subdomain needs an allowlist decision (explicit entry vs. suffix rule — decision 5). Failure modes: (i) the broker origin is down/unreachable → AI fails everywhere (the authored experience still works; per-origin fallback keys cover it during the migration period — §6, Phase 2); (ii) the broker iframe is blocked or cannot read its storage (Safari ITP / third-party-cookie blocking — the iframe is same-site, not third-party, but storage access in a cross-origin iframe must be **verified in Safari/Firefox/Chrome with default privacy settings** before launch; the Storage Access API is the fallback if access is denied — see §8); (iii) the broker page drifts from minimal (a new dependency, a skin, user content) — mitigated by keeping it a separate codebase with a review rule.

**Authored experience.** Preserved. No key is needed to visit any subdomain; the broker only enables AI. Nothing gates the openings, rating widgets, or episodes behind configuration.

---

## 5. Architecture C — Parent-domain cookie, and apex iframe

### C1. A `Domain=.capades.io` cookie holding the key(s) — REJECTED

**What it would be.** A cookie with `Domain=.capades.io` containing the API key(s), readable by JavaScript on every subdomain.

**Why it is not viable.** A cookie is the wrong store for a credential the browser's JavaScript needs to send to a third-party API, for two independent reasons.
1. **If JavaScript can read it, every subdomain can read it.** A non-`HttpOnly` cookie is visible via `document.cookie` on *any* subdomain. A compromise of *any one* subdomain therefore exposes the key — the blast radius is the union of all subdomains, strictly worse than A (where a compromise exposes only that origin's keys) and worse than B (where a compromise exposes no key). The cookie also has to be settable and clearable, and any page that can write it can overwrite it.
2. **If JavaScript cannot read it (`HttpOnly`), the browser cannot use it to call the provider.** The provider call needs the key in a header or URL, which only JavaScript can set. An `HttpOnly` cookie could only work if a *server* proxied the provider call — which is the server-broker variant, with its custody problem (§4).
3. **Cookies are sent to the server.** A `Domain=.capades.io` cookie is attached to every request to every `*.capades.io` host, including page loads. The Hostinger server would receive the key in the `Cookie` header on every request, and it could appear in server access logs. A credential must not be sent to a server that does not need it. (The existing age-verified cookie is a flag, not a credential, and it is host-only on `*.capades.io` for exactly this reason — Groundwork §4.)
4. **Size and semantics.** Cookies are ~4 KB each and are designed for server session state, not for client-side secrets. Using one for an API key is a misuse that creates the server-log and cross-subdomain-read exposures above.

**Verdict: rejected.** Do not store keys in a cookie. (The existing `sexcapades_age_verified` cookie is fine — it is a flag, not a key — and its host-only behaviour on `*.capades.io` is correct.)

### C2. An iframe on the parent domain (capades.io) as the key store — viable but worse than B

**What it is.** The same client-side broker as B, except the key-holding origin is the apex `capades.io` instead of a dedicated `ai.capades.io`. The client subdomains embed a hidden iframe from `capades.io`, which holds keys in the apex origin's `localStorage` and answers `postMessage` requests.

**How it differs from B.** Functionally it is B with a different key-holding origin. The security difference is the point: `capades.io` is **not a minimal origin** — it serves the Flex skin app (the full app, with skins, user content, and the whole bundle). Its attack surface is as large as any skin subdomain's, so the hardening advantage of B is lost. If the apex is compromised, all keys are exposed — and the apex is a large, user-facing app, so that is a larger risk than a minimal broker page. It also conflates the key store with a user-facing app origin (the apex's `localStorage` already holds Flex profiles, the gate pass, and other state — Groundwork §4, §5 — so keys would sit alongside user data on a busy origin). On usability it has one small advantage: the user is already on `capades.io` (it is the home), so configuring there feels natural, whereas `ai.capades.io` is a page the user may never visit directly. That advantage does not outweigh the loss of hardening. **Verdict: viable as a fallback if a dedicated subdomain cannot be created, but strictly worse than B. Prefer B.**

---

## 6. Architecture D — User-driven export/import (file / QR / sync-card)

**What it is.** The user exports their provider configuration (keys, plus provider/model choice) as a bundle — a file, a QR code, or a sync-card in the style of the existing profile sync-card — from one subdomain, and imports it on another. It reuses the existing profile-moving machinery (export file, QR, `#share=` link — Groundwork §5) for keys instead of profiles.

**Security.** The bundle *is* a copy of the keys. A plaintext file can be left on a shared machine, emailed, or backed up somewhere the user forgets; a QR code is visible on screen (shoulder-surfing, screenshots, a photo). If the bundle is encrypted with a user-chosen passphrase, that risk drops, but the user must remember a passphrase and the import flow gains a step. The bundle must **never be put in a URL** (no `#key=` fragment, no `?key=`): URLs enter browser history, server logs, and `Referer` headers, and the app already uses `#share=` for profile data — the analogous pattern for keys would be a credential-in-URL exposure. After import, the key lives in that subdomain's `localStorage` (per-origin), so an imported key is again stealable by an XSS on that origin — the same exposure as A, multiplied by every origin the user imports to. Revocation is the worst of any architecture: the user must clear the key on *each* origin separately **and** delete/rotate the bundle (and any copies of it). A lost bundle is a lost copy of the keys until the user rotates them at the provider console.

**Usability.** This fails the objective in the way that matters most: every new subdomain requires a multi-step export/import (go to the source subdomain, export, carry the file/QR, go to the target subdomain, import). That is a **configuration interruption at entry** to a new subdomain — the thing the "no configuration interruption at entry" rule forbids. The QR/sync-card is the most usable variant (scan a code), but it still requires the user to have a device with the key and to perform the transfer. It is explicit and user-controlled (the user always knows where their keys are), and it works offline with no new infrastructure — but it is the most friction for the "configure once" goal.

**Cost.** The user pays (their own key). No central funding.

**Maintenance.** Needs new export/import UI for keys and a bundle format. A new subdomain needs nothing in code — but it needs a manual import by the user. Failure modes: the user loses the bundle (must re-enter keys), exports a stale key, or leaves a plaintext bundle somewhere it can be found.

**Authored experience.** Not gated (no key is needed to visit). But AI on a new subdomain *is* gated behind the export/import flow, which is a configuration interruption at entry.

**Verdict: not the primary architecture. Viable — and valuable — as a fallback and as a manual migration path** (for users who do not want any cross-origin mechanism, or as the way to move keys during the migration in §6, Phase 2). If the bundle is offered, encrypt it with a user-chosen passphrase (or at minimum warn that it is a plaintext copy of the keys). Do not build D as the main answer to "configure once".

---

## 7. Other approaches considered

- **A server-side key vault (project-run, with accounts).** Rejected. It would require accounts (forbidden by constraint 2), put user keys in central custody (a credential store to secure, back up, and answer for), need a server the project does not have, and create a single point of failure that the user cannot inspect or clear. It does not create centrally *funded* usage (the user's key still pays), but it creates centrally *held* credentials, which is a larger trust escalation. Not recommended.
- **Putting the key in a URL to carry it between subdomains** (`?key=`, `#key=`, or reusing the `#share=` pattern for keys). Rejected. URLs enter browser history, server logs, and `Referer` headers. The groundwork already flags Gemini's `?key=` as an exposure (Groundwork §8); using a URL as the transport would create the same exposure deliberately. Keys must never go in URLs.
- **Service-worker or IndexedDB sharing.** Not possible across origins — both are per-origin (Groundwork §4, §5). Rejected as a mechanism.
- **One origin for all skins (path-based routing, e.g. `capades.io/<skin>`, instead of subdomains).** Considered and rejected as a BYOK fix: it would restructure the site's subdomain-per-skin model (hosting, DNS, bookmarks, per-skin manifests, Patreon redirect URIs), which is a product/hosting decision far beyond BYOK. BYOK should not drive a site restructure.
- **Browser extension, WebAuthn/passkeys, or provider OAuth.** Not viable. There is no extension (requiring one is a large barrier); passkeys authenticate a user, they do not store arbitrary API keys; the providers issue API keys for this use, not an OAuth flow the app can use (Google Cloud has OAuth, but the app's Gemini path is the Developer API key). Not pursued.
- **Patreon OAuth session as the trust anchor.** Not viable. The Patreon token is per-subdomain and `sessionStorage`-bound (Groundwork §4), so it does not help share anything; and tying AI configuration to Patreon membership would be wrong (BYOK is not a member benefit, and it would create an account dependency — constraint 2).
- **Encrypting keys with a user passphrase, stored per-origin.** Not a sharing mechanism on its own — it still needs a way to move the ciphertext between origins (broker, cookie, or export). Useful as an *enhancement* to D (encrypt the export bundle) or as defence-in-depth inside the broker, but it does not solve the sharing problem and it adds a passphrase step on every subdomain. Not a standalone architecture.

---

## 8. Recommendation

**Adopt Architecture B — a dedicated trusted-origin AI broker (client-side iframe on `ai.capades.io`) — as the target architecture, with A (per-origin keys) retained as the fallback and D (export/import) as a manual migration/fallback path. Reject C1 (cookie) and the URL-transport and server-vault approaches.**

**Rationale, in one paragraph.** B is the only architecture that meets "configure once" without accounts, without a server, and without gating the authored experience, while *reducing* key-theft risk relative to today: it takes keys out of N full-app origins and puts them on one origin that can be made minimal and separately audited. Its residual risks are honest and bounded — a compromised broker exposes all keys (mitigated by keeping it minimal and separately reviewed), and a compromised client can abuse quota without stealing the key (mitigated by per-origin rate limiting, a one-time per-origin confirmation, and a usage log). A fails the objective. C1 is unsafe. C2 loses B's hardening. D fails the "no configuration interruption at entry" rule as a primary mechanism. The server vault adds custody and accounts.

**What B must include to earn the recommendation (design requirements, not optional):**
1. The broker origin (`ai.capades.io`) runs a **separate, minimal codebase** — a small static page plus a small broker module. No skins, no user content, no third-party scripts, strict CSP, no analytics. Any change to it is reviewed.
2. **Origin checks on both sides** of the `postMessage` protocol, against an explicit allowlist (or a strict suffix rule — decision 5). The broker never returns a key; the client never sends a key except in an explicit migration.
3. **Key entry on the broker origin** (decision 3) — the user visits `ai.capades.io` (or a popup to it) to add/remove keys, so a key is never typed into a client subdomain. If the owner instead allows entry on a client subdomain, that must be a conscious acceptance that the key transits that origin at entry time.
4. **Quota-abuse mitigations**: per-origin rate limiting, a one-time per-origin user confirmation ("allow discourse.capades.io to use your key?"), and a usage log on the broker page (origin, time, provider/model — no prompt content).
5. **Graceful degradation**: if the broker is unreachable or has no key, the client falls back to per-origin keys if present, else shows a configure affordance. The authored experience (openings, rating widgets, episodes) always works with no key.
6. **Provider/model choice stored on the broker**, so it is shared and persisted (fixing Groundwork §2) — not just the keys.
7. **No keys in URLs, logs, analytics, exports, or cookies** — carried over from today (Groundwork §8), plus the Gemini header change (§9).

---

## 9. Migration strategy (from today's per-origin keys to B)

The migration must preserve existing configurations safely: a user who already has keys must not lose AI access at any step, and no step may expose a key more widely than today.

**Phase 0 — Hygiene (independent of the broker; do first).**
- **0.1 Firebase.** Verify no callers outside `app/js/` + `app/html/` (check the Playwright fleet, any test harness, and the repo for `SexcapadesGemini` / `firebase-ai-init`), then remove `app/js/firebase-ai-init.js` and its `<script>` tags, and restrict or delete the Firebase API key in Google Cloud Console. See §10 for the reasoning and the owner decision. This removes a hardcoded credential and a BYOK bypass before any new key-sharing is built.
- **0.2 Gemini header.** Switch Gemini calls to the `x-goog-api-key` header, with `?key=` as a fallback on 401/404 (the reported `AQ.`-key edge case). Verify with a test call using a real key. See §11.
- **0.3 postMessage hygiene.** Add an origin check to the existing Scene Sentinel `message` listener (Groundwork §4). This sets the pattern the broker will follow and closes an existing hole (any page could currently open Scene Sentinel by posting the right `type`).
- **0.4 Persist provider choice per origin.** Add a small `localStorage` key for the active provider (and, where it makes sense, the model), so the choice stops resetting to Gemini on reload. This is a small usability fix that helps even before the broker, and it gives the broker a persisted choice to share in Phase 3.

**Phase 1 — Broker origin + protocol (the core build).**
- Create `ai.capades.io` (DNS + Hostinger subdomain — owner-side wiring, as for other subdomains). Serve the minimal broker page + broker module (§8, requirement 1).
- Define and implement the `postMessage` protocol with origin checks both ways, request IDs, and no keys in payloads (§8, requirement 2).
- Build the key-management page on the broker origin (add / replace / remove keys, provider/model choice, usage log) (§8, requirements 3–4).
- Build the client library (embed the hidden iframe, send requests, handle timeouts/failures, fall back — §8, requirement 5). It should expose the same interface the panels use today so the Scribe/Setter/negotiation panels change as little as possible.

**Phase 2 — Dual-mode + migration (the safe transition).**
- The client **prefers the broker**; if the broker is unreachable or has no key for the requested provider, it **falls back to the per-origin `localStorage` key** (today's behaviour). Nothing breaks for users who already have keys.
- **Migration affordance.** In the key dialog, when a per-origin key exists and the broker is reachable, offer "Move my keys to the shared broker". On explicit user click: the client sends the key to the broker via `postMessage` (the key transits the client origin once — the same exposure as today, and a one-time, user-initiated act), the broker stores it, and the client **deletes the per-origin copy** (after confirmation) so there is only one copy. Offer D (export/import, optionally passphrase-encrypted) as the manual alternative for users who prefer it.
- During this phase, both stores exist. The broker is the primary; per-origin is the fallback. The usage log on the broker page lets the user see which origins used the key.

**Phase 3 — Shared provider/model choice.**
- Move the provider/model choice onto the broker (read from / written to the broker), so it is consistent across subdomains. This fixes the groundwork's "provider choice is not persisted" gap (Groundwork §2) across the ecosystem, not just within one origin. The per-origin choice (Phase 0.4) remains the fallback when the broker is unreachable.

**Phase 4 — Cutover (owner decision).**
- After a soak period with the broker stable: stop writing **new** per-origin keys (the dialog writes to the broker only). Keep *reading* per-origin keys as a fallback.
- **Removing per-origin key storage entirely is a separate owner decision** (decision 9). It would break users who never migrate, so it needs a notice period and owner approval. Do not do it silently.

Throughout all phases: the authored experience is never gated. If no key is available anywhere, AI features show a configure affordance; the map, rating widgets, openings, and episodes work.

---

## 10. Phased implementation plan

| Phase | Work | Owner input needed before starting? |
|---|---|---|
| 0. Hygiene | Remove Firebase path (after caller check); Gemini header + fallback; origin-check the Sentinel listener; persist provider choice per origin | Decisions 6 (Firebase: remove vs. keep as a free tier) and 7 (Gemini header) — see §12 |
| 1. Broker core | `ai.capades.io` origin + minimal broker page; `postMessage` protocol (origin checks both ways, request IDs, no keys in payloads); key-management page + usage log; client library (iframe embed, timeout/fallback) | Decisions 1 (adopt B), 2 (broker origin name), 5 (allowlist form) |
| 2. Dual-mode + migration | Broker-preferred / per-origin-fallback client logic; "Move my keys to the broker" affordance; export/import (D) as manual path (optionally passphrase-encrypted) | Decision 3 (key entry: broker-only vs. also on clients) and 4 (per-origin confirmation / rate limits) |
| 3. Shared choice | Provider/model choice on the broker; per-origin choice as fallback | Decision 11 (include narration TTS model/cast in the broker, or keep per-origin) |
| 4. Cutover | Stop writing new per-origin keys; keep reading them as fallback; (later, only on owner approval) remove per-origin storage entirely | Decision 9 (when/if to remove per-origin storage) |

Each phase is independently shippable and independently verifiable (§11). Phase 0 can land before any broker decision. Phase 1 is the main build. Phase 2 is the user-visible transition. Phase 3 is a settings improvement. Phase 4 is a cleanup that needs an explicit owner call.

---

## 11. Verification plan

Verification must be done **in a real browser**, not only by code review — origin and storage behaviour is browser-enforced. Use the project's live-browser / Playwright-fleet method on the real subdomains, plus targeted security probes.

**Per phase (functional).**
- Phase 0: `window.SexcapadesGemini` is `undefined` on boot; no `firebase-ai-init.js` in the bundle or the served HTML; a Gemini generation succeeds with the header (and, if the header fails on an `AQ.` key, with the `?key=` fallback); the Sentinel `message` listener ignores a message from a non-app origin; the provider choice survives a reload (no longer resets to Gemini).
- Phase 1: on each subdomain, configure a key once on the broker, then use Scribe / the Setter / the negotiation guide on *every* other subdomain without re-entering it; the provider/model choice is the same on all subdomains; removing a key on the broker disables AI on all subdomains; the broker page shows the usage log.
- Phase 2: with the broker unreachable (block `ai.capades.io`), AI still works from a per-origin key if one exists, and the authored experience works with no key anywhere; the "Move my keys" flow moves the key and deletes the per-origin copy (verify the per-origin `localStorage` key is gone afterwards); the export/import path moves a key without putting it in a URL.
- Phase 3: change the provider on one subdomain; it is the provider on the next subdomain. Change the model; same.
- Phase 4: with per-origin writing stopped, a new key entered in the dialog lands on the broker, not in per-origin `localStorage`.

**Security probes (do these explicitly; do not assume them).**
1. **Broker localStorage isolation.** From a page on a skin subdomain, attempt to read the broker origin's `localStorage` (must fail — same-origin policy) and attempt to read a key via the broker (must fail — the broker never returns keys).
2. **Origin spoofing.** From a page on a non-`capades.io` origin, and from lookalike origins (`evil-capades.io`, `capades.io.evil.com`), `postMessage` a generation request to the broker (must be rejected by the allowlist). From a page on an allowed origin, verify the broker's response is accepted only when `event.origin` is the broker origin.
3. **Compromised-client abuse.** Simulate an XSS on a test subdomain that floods the broker with generation requests. The per-origin rate limit must cap it, the usage log must show it, and the key must not be exfiltrated (the attacker's page must not obtain the key string).
4. **Key-in-URL.** In devtools Network, confirm no API key appears in any request URL (after the header change) and no key appears in any `console` output or in the status line. Confirm the broker's error messages never echo a key or a URL containing one.
5. **Cookie / export / analytics.** Confirm no key is set as a cookie, no key is in any export/QR/`#share=` payload, and no key is in any analytics event (re-run the groundwork §8 audit after the broker lands).
6. **Browser matrix.** Chrome, Firefox, and Safari (including with third-party-cookie blocking / enhanced tracking protection) — verify the broker iframe can read its own `localStorage` and that generations work. If Safari denies storage access in the iframe, implement the Storage Access API flow and re-verify. This is a launch gate, not an assumption.
7. **Firebase removal.** After Phase 0, grep the served bundle and HTML for `firebase-ai-init`, `SexcapadesGemini`, and the Firebase project id; all must be absent.
8. **Authored-experience gate check.** With no key anywhere (fresh profile, broker empty, no per-origin keys), open each subdomain and confirm the openings, rating widgets, and episodes load and work, and the AI panels show a configure affordance — never a block.

**Regression.** After each phase, re-run the groundwork §8 exposure audit (URL, log, analytics, export, cookie, DOM) and the live-build verification (served bytes on all subdomains, as the project does for deploys).

---

## 12. Decisions that need the owner's input

These are consequential and I do **not** decide them. Each needs the owner's word.

1. **Adopt the broker (B) as the target architecture, or stay on per-origin keys (A)?** This commits to a new origin and a cross-origin protocol. It is the central decision of this report.
2. **The broker origin name.** `ai.capades.io` is the proposal. Another name is fine, but it needs DNS + Hostinger subdomain wiring (owner-side, as for other subdomains) and it must be a name the user can recognise as the place their keys live.
3. **Key entry: broker-only, or also on client subdomains?** Broker-only is the most secure (a key is never typed into a client origin). Allowing entry on a client subdomain is more convenient, but the key transits that origin at entry time (the same exposure as today). This is a security-vs-convenience trade-off.
4. **Quota-abuse controls.** Should the broker require a one-time user confirmation per new origin ("allow discourse.capades.io to use your key?"), or allow any allowlisted origin silently? And what per-origin rate limit? Silent is smoother; confirmation is safer against a compromised subdomain spending quota. (Rate limiting and a usage log are recommended either way.)
5. **Origin allowlist form.** An explicit list of subdomains (safer; a new subdomain needs a code change + deploy to be added) or a suffix rule (`*.capades.io` + the apex, so a new trusted subdomain works automatically)? The suffix rule is more maintainable; the explicit list is safer if an untrusted subdomain is ever created. Related: what counts as a "trusted subdomain" for the future, and who decides?
6. **The Firebase hardcoded-key path: remove, or keep as a deliberate free tier?** The recommendation is to remove it (dead code, hardcoded credential, BYOK bypass — §10). Keeping it would mean the project deliberately offers a built-in provider — i.e. **centrally funded AI usage**, which the assignment forbids without explicit owner approval — and it would need a billing cap, usage monitoring, and API restrictions on the Firebase key. If the owner wants a free tier, that is a separate product decision, not a leftover.
7. **The Gemini header change (x-goog-api-key, with `?key=` fallback)?** Low-risk, but it changes the API call path on every Gemini call (text + TTS). Approve the change (and the fallback for the reported `AQ.`-key edge case — §11).
8. **Profile continuity: is it in scope at all, and as what?** Shared AI configuration does **not** authorise rating disclosure. If cross-subdomain profile continuity is ever wanted, it must be a **separate** project with its own explicit participant-controlled mechanism (§10) — not a ride on the key broker. The owner should confirm that separation, and whether profile continuity is wanted at all.
9. **When (if ever) to remove per-origin key storage entirely?** Keeping it as a fallback is safest; removing it breaks users who never migrate. Needs a notice period and an explicit call.
10. **Broker usage visibility.** Should the broker page show a usage log (which origin used the key, when, provider/model — no prompt content) so the user can spot abuse? Recommended, but it is a transparency feature the owner should approve.
11. **Narration settings in the broker?** The narration TTS model, speed, and per-character cast are currently per-origin `localStorage` (Groundwork §7). Should the broker also hold them (so narration is consistent across subdomains), or keep them per-origin? The assignment is about AI-provider configuration; narration settings are adjacent scope.
12. **New-subdomain onboarding.** When a new trusted subdomain is added, does it get broker access automatically (suffix rule) or by explicit allowlist entry (code change + deploy)? (Overlaps decision 5; the owner should state the process.)

---

## Appendix A. The Firebase hardcoded-key path (separate item)

**What it is.** `app/js/firebase-ai-init.js` hardcodes a Firebase config — `apiKey: "AIzaSyBIWyG1LQVhjXatvsDYPQipirowklMB5Q8"`, `authDomain: "sexcapades-8adb4.firebaseapp.com"`, `projectId: "sexcapades-8adb4"`, plus storage bucket, sender id, app id, measurement id — initialises Firebase + Vertex AI, builds a hardcoded `gemini-1.5-flash` model, and exposes `window.SexcapadesGemini` with a `generateText(prompt)` method. It is loaded on **every** app boot (`app/html/09-tail.html:100`, `app/sexcapades-5.0.html:2183`, hosted `app.html:2183`). **No caller was found** in the app source. (Groundwork §6.)

**Assessment.**
- **Security.** A Firebase *web* API key is a project identifier, not a secret in the same sense as a server key — Firebase's own model is that the key is embedded in client code and the protection comes from API restrictions and Firebase Security Rules / App Check. That does **not** make it safe to leave: if the key has no API restrictions and no App Check, anyone who reads it from the public repo or the served bundle can call Firebase services on the `sexcapades-8adb4` project. The key is in the public repo, so it is already public.
- **Billing / BYOK bypass.** If any code ever calls `window.SexcapadesGemini.generateText`, usage bills the `sexcapades-8adb4` Firebase project — i.e. **centrally funded AI usage**, which the assignment forbids as a model, and a bypass of BYOK entirely (the user would get AI without their own key, and the project would pay). Today it appears dead, so no billing is occurring through it — but the path is live in the bundle and one caller (a future feature, a test harness, a bookmarklet) would switch it on silently.
- **Attack surface.** A module that initialises Firebase + Vertex AI on every boot, with no callers, is dead code that increases the boot attack surface for no benefit. `gemini-1.5-flash` is also an old model.

**Recommendation: remove it.** (1) Verify no callers outside `app/js/` + `app/html/` — check the Playwright fleet, any test harness, and the repo for `SexcapadesGemini` / `firebase-ai-init` (the groundwork could not establish this — Groundwork §9). (2) Delete `app/js/firebase-ai-init.js` and its three `<script>` tags. (3) In Google Cloud Console, restrict the Firebase API key (API restrictions to the Firebase project, and HTTP-referrer restrictions if applicable) or delete it if the project is unused; decide the fate of the `sexcapades-8adb4` project itself. **Owner decision 6** is whether to remove it (recommended) or keep it deliberately as a free tier (which needs a billing cap and monitoring, and is a separate product decision).

---

## Appendix B. Participant-controlled cross-site profile continuity (separate item)

**The separation.** Shared AI configuration does **not** authorise rating disclosure. Key sharing is about a *credential* (a secret the user owns); profile continuity is about *personal data* (ratings, notes — a participant's history, which FOUNDATION §3 says is theirs to control: "a participant's history of ratings is theirs to control", "a person can participate fully without creating a longitudinal record"). They must not ride on the same mechanism, because:
- If ratings rode on the key broker, then the broker — and any compromised client that can abuse the broker — could obtain ratings. A compromise of the credential path would become a disclosure of personal data.
- The existing profile-moving mechanisms are explicit, user-initiated, and participant-controlled (export file, QR / sync-card, `#share=` link — Groundwork §5). Any cross-site continuity must preserve that character: opt-in, per-profile, revocable, and never automatic.
- DEVELOPMENT.md says "Cross-subdomain profile handoff needs implementation and verification" — it is a separate, not-yet-implemented feature, not a consequence of sharing keys.

**What profile continuity would need (if it is ever wanted).** A **separate** mechanism from the key broker — e.g. a dedicated profile handoff that is user-initiated per transfer (building on the existing export/QR), or a separate profile-broker origin with its own explicit consent flow per transfer. It would need: (i) explicit user consent for each transfer (which profile, to which subdomain); (ii) no automatic sync; (iii) revocability (the user can remove the profile from a subdomain); (iv) no rating disclosure to a subdomain the user has not chosen; (v) the ratings must never be sent to the key broker and must never be included in AI prompts except as the user explicitly includes them on their own origin (the Scribe/Setter already include profile data in prompts on the user's own origin, by the user's action — that is not cross-subdomain disclosure). **Owner decision 8** is whether profile continuity is in scope at all, and if so as a separate project.

**Note on the Ensemble.** DEVELOPMENT.md's public experience ("anonymous local progress and optional revisit; ratings contribute to actual Meta-Indaba profile, no account required") implies a profile that can be revisited — but it does not say that profile must follow the user across subdomains automatically. Local progress per subdomain satisfies the brief as written; cross-subdomain continuity is an additional feature, not a requirement of it.

---

## Appendix C. The Gemini key-in-URL-query-string exposure (separate item)

**What it is.** The Gemini key is sent as `?key=` in the URL on every Gemini call (models-list GET, stream endpoint, unary endpoint — Groundwork §8). Grok/OpenAI keys go in the `Authorization: Bearer` header, not the URL. Consequences (Groundwork §8): the key is visible to Google (expected — it is their API), to browser devtools, and to any MITM proxy; it is **not** added to browser history (`fetch` creates no history entries) and **not** cached by the service worker (cross-origin requests are skipped — Groundwork §4). Whether the browser's own HTTP cache retains the models-list GET depends on Google's response `Cache-Control` headers (not established — Groundwork §9). A further exposure worth checking: if a provider error message ever echoes the request URL, the key could appear in the status line — the groundwork found no key in log calls, but the error-message path should be re-checked after any change.

**Can it be changed? Yes.** Google's Generative Language API accepts the API key in the `x-goog-api-key` HTTP header as an alternative to the `?key=` query parameter. This is confirmed by Google's own developer forum and by multiple independent sources: the header and the query parameter are the two supported channels for the same credential. (Verified by web search, 2026-12-01; sources include Google AI Developers forum, "Gemini API returns 401 ACCESS_TOKEN_TYPE_UNSUPPORTED", and the Gemini API troubleshooting guide.)

**One caveat, and why a fallback is needed.** A recent report (2026-11-14) says new-style Google AI Studio keys (prefixed `AQ.`) can *list models* with the header but POST `generateContent` returns an empty-body HTTP 404 with that header, while `?key=` works. That report is single-sourced and may reflect a key-configuration issue (API restrictions) rather than a header problem — but it is recent and specific, so the header change must be **verified with a real `AQ.` key** before shipping, and the code should **fall back to `?key=` on 401/404** if the header call fails.

**Recommendation: switch Gemini calls to the `x-goog-api-key` header, with `?key=` as a fallback on 401/404.** This removes the key from the URL, so it will not appear in devtools URL columns, proxy logs, or any error message that echoes the URL, and it makes the Gemini path consistent with Grok/OpenAI (header-based). It does **not** make the key invisible: the key is still visible in devtools (in the request headers) and to a MITM proxy that can intercept the connection. The fundamental protection in transit is HTTPS (which encrypts URL and headers). The header change reduces URL-based exposure; it does not eliminate key visibility to someone who can inspect the user's traffic or devtools. If the header turns out not to be accepted (the `AQ.` edge case), keep `?key=` and accept it as Google's API design — with the standing rule that the app must never log request URLs. This is a code change to `10b-ai-byok-core.js` (models list, stream endpoint) and `10d-scribe-tts-narration.js` (TTS endpoints), and it is Phase 0.2 of the migration. **Owner decision 7.**

---

## What could not be established

- Whether the Firebase/Vertex AI path is intentionally dormant, legacy, or invoked from outside `app/js/` + `app/html/` (a test harness, bookmarklet, or the Playwright fleet). The groundwork could not establish this (Groundwork §9); Phase 0.1 requires checking it before removal.
- Whether the browser's own HTTP cache retains the Gemini models-list GET (with `?key=`). Depends on Google's response `Cache-Control` headers, not on this code (Groundwork §9).
- Whether the broker iframe's `localStorage` access works under Safari ITP / third-party-cookie blocking. This must be verified in a real browser matrix (§11, probe 6) — I did not test it.
- Whether the `x-goog-api-key` header works for the project's actual keys (including any `AQ.`-prefixed key). The header is a documented alternative, but the recent `AQ.` 404 report means it must be verified with a real key before shipping (Appendix C).
- Whether any real user's live `localStorage` currently holds a BYOK key on any subdomain (the groundwork inspected code only — Groundwork §9). The migration's dual-mode design assumes some users do, and preserves them.
- The exact per-origin rate limit and the exact allowlist that would be right for the broker — those are owner decisions (decisions 4 and 5), not facts I can derive.
- I did not verify the hosted/bundled copies are byte-identical to the source at the groundwork commit (Groundwork §9); I cited source files, as the groundwork did.

---

## Sources

- Groundwork report: `~/workspace/your_files/byok-current-architecture-2026-11-30.md` (36 file:line citations; § references above).
- FOUNDATION.md: `~/workspace/FlexCapades/docs/collaboration/FOUNDATION.md` (canonical, D001).
- Ensemble DEVELOPMENT.md: `https://github.com/jasonwrinkle-source/capades-skins/blob/main/characters/ensemble/DEVELOPMENT.md` (fetched 2026-12-01).
- Gemini `x-goog-api-key` header: Google AI Developers forum, "Gemini API returns 401 ACCESS_TOKEN_TYPE_UNSUPPORTED for an account-bound AQ authorization key" (discuss.ai.google.dev); Gemini API troubleshooting guide ("The API key has to reach the auth layer, and the x-goog-api-key header (or the ?key= query parameter) is the supported channel"); and the 2026-11-14 `AQ.`-key 404 report (chatoverflow.dev) that motivates the fallback.
