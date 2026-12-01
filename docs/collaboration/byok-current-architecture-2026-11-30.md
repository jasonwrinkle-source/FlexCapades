# Current BYOK / AI-Provider Architecture — Factual Groundwork

**Repo:** `~/workspace/FlexCapades`, main branch at `4fd0a9ef` ("Assign shared ecosystem BYOK architecture investigation to YoBiche").
**Date:** 2026-11-30.
**Scope:** factual inspection only — what actually exists in the code. No design, no recommendation.
**Method:** source files under `app/js/` and `app/html/` are the source of truth. Copies under `site-tree/public_html/hosted/` are generated/bundled by the packager; line numbers below cite the source files. Claims I could not establish from the code are listed in §9 rather than guessed.

The four files that carry almost all of the BYOK behavior:

- `app/js/modules/10b-ai-byok-core.js` — shared core: provider config, key storage helpers, model discovery, streaming generation.
- `app/js/modules/10c-scribe-story-gen.js` — Scribe text generation panel.
- `app/js/modules/10e-setter-ai-byok.js` — Scene Setter play-guide panel + negotiation-guide (discussion plan / readable version) panel, including e-sign.
- `app/js/modules/10d-scribe-tts-narration.js` — Scribe narration (Gemini TTS + multi-character casting, Phase 1).
- `app/html/03-views.html` — the HTML for all four panels plus the app-wide key dialog.
- `app/js/firebase-ai-init.js` — a separate, built-in provider path (see §6).

---

## 1. Key storage

**Where:** `localStorage` only. No sessionStorage, IndexedDB, cookie, or config file holds a BYOK key.

**Key names** — one per provider, returned by `getStorageKey()` (`app/js/modules/10b-ai-byok-core.js:41-45`):

| Provider | localStorage key |
|---|---|
| gemini | `sx_gemini_byok_api_key` |
| grok | `sx_grok_byok_api_key` |
| openai | `sx_openai_byok_api_key` |

**Encryption / obfuscation:** none. The save path stores the raw trimmed value with no encode, hash, or encrypt step: `localStorage.setItem(getStorageKey(prov), val)` (`10b-ai-byok-core.js:150`). The read path (`getStoredOrInputKey`, `10b-ai-byok-core.js:47-54`) reads the dialog input first and falls back to `localStorage.getItem(getStorageKey(provider))` (`10b-ai-byok-core.js:50`). `loadSavedKey` fills the dialog input from localStorage on open (`10b-ai-byok-core.js:122-133`).

**The key form:** there is exactly one. The app-wide dialog `#aiKeyDialog` (`app/html/03-views.html:665-688`):

- provider select `#aiKeyProvider` (`03-views.html:675`, gemini/grok/openai, gemini selected)
- key input `#aiKeyInput` — `<input type="password" … autocomplete="off">` (`03-views.html:684`)
- Save `#aiKeySaveBtn` (`03-views.html:685`), Clear `#aiKeyClearBtn` (`03-views.html:686`)
- status `#aiKeyStatus` (`03-views.html:688`), get-key link `#aiKeyGetLink` (`03-views.html:681`)
- wired by `initAiKeyDialog` (`10b-ai-byok-core.js:518-558`); opened via `window.__sxOpenAiKeyDialog` and by every `.ai-key-manage-btn` button.

The consolidation comment states the position plainly (`10b-ai-byok-core.js:520-529`): "the ONE key form in the app. The tool panels keep only a status line and a Manage button … the keys were always shared — one localStorage key per provider — so this is a pure UI consolidation with no storage change."

**Per-panel key inputs are gone from the HTML.** The Scribe, Setter, and negotiation-guide panels each show only a status line + a "Manage AI key" button (`03-views.html:296-305` negGuide, `03-views.html:368-378` setter, `03-views.html:495-505` scribe). The element IDs the JS still references — `scribeGeminiKey`, `setterGeminiKey`, `negGuideGeminiKey` and their Save/Clear/GetKeyLink buttons — return **no matches anywhere in `app/html/`**. The JS still looks them up (`10c-scribe-story-gen.js:9-11`, `10e-setter-ai-byok.js:10-12`, `10e-setter-ai-byok.js:438-441`) but they resolve to `null`; every read guards (`keyInput ? … : ""`) and falls back to localStorage. So today the panels can only *read* the shared key; the only place a key can be *written or cleared* is the app-wide dialog.

**Panel copy** (all three panels) says the same thing: "one key per provider, set once in the app-wide AI key dialog … Keys live only in your browser's local storage." (`03-views.html:292` negGuide, `03-views.html:363` setter, `03-views.html:490` scribe.)

**Sync between panels:** on save or clear the dialog dispatches `window.dispatchEvent(new CustomEvent("sx-ai-key-changed"))` (`10b-ai-byok-core.js:541`). Listeners refresh the panel status line and model list: Scribe (`10c-scribe-story-gen.js:73`), Setter play guide (`10e-setter-ai-byok.js:109`), negotiation guide (`10e-setter-ai-byok.js:1645`).

**Revocation / removal / replacement flow:**

- Remove: the dialog's Clear button calls `localStorage.removeItem(getStorageKey(prov))` for the *currently selected provider only* (`10b-ai-byok-core.js:174`), clears the input, refreshes the status line, and fires `sx-ai-key-changed`.
- Replace: save a new key over the old one through the same `setItem` path (`10b-ai-byok-core.js:150`). There is no separate "replace" flow.
- Server-side revocation: none in the app. A compromised key can only be revoked at the provider's console (Google AI Studio / console.x.ai / platform.openai.com). The dialog links only to the providers' "get key" pages (`10b-ai-byok-core.js:9-33`).
- Because storage is per-origin (§4), clearing a key on one subdomain does **not** clear the same provider's key saved on another subdomain — each must be cleared separately. No cross-origin clear exists.

---

## 2. Provider / model settings

**Providers supported: exactly three** — Gemini, Grok, OpenAI — defined in `PROVIDER_CONFIG` (`10b-ai-byok-core.js:9-33`):

| Provider | Key placeholder | Get-key link | Default models | Endpoint |
|---|---|---|---|---|
| gemini | `Paste Gemini API key (AIzaSy...)` | `https://aistudio.google.com/app/apikey` | `gemini-flash-latest`, `gemini-3.8-flash`, `gemini-3.7-flash`, `gemini-pro-latest` | none hardcoded; `https://generativelanguage.googleapis.com/v1beta/models/<model>:streamGenerateContent` built inline (`10b-ai-byok-core.js:374`) |
| grok | `Paste xAI Grok API key (xai-...)` | `https://console.x.ai` | `grok-2`, `grok-2-latest`, `grok-beta` | `https://api.x.ai/v1/chat/completions` |
| openai | `Paste OpenAI API key (sk-...)` | `https://platform.openai.com/api-keys` | `gpt-4o`, `gpt-4o-mini`, `gpt-4-turbo` | `https://api.openai.com/v1/chat/completions` |

Gemini also has a `fallbackModels` list: `gemini-3.8-flash`, `gemini-2.5-flash`, `gemini-pro-latest`, `gemini-flash-latest` (`10b-ai-byok-core.js:14`).

**Default provider: Gemini.** `getActiveProvider` returns `"gemini"` when there is no select or its value is empty (`10b-ai-byok-core.js:36-38`). All four provider selects (dialog + three panels) have Gemini selected in the HTML (`03-views.html:676`, and the three panel selects at `03-views.html:297`, `03-views.html:369`, `03-views.html:496`).

**Provider choice is NOT persisted.** There is no localStorage key for the provider anywhere in the code. The provider is read from each panel's own `<select>` at call time (`10c-scribe-story-gen.js:24-26`; `10e-setter-ai-byok.js:44-46`; negotiation guide equivalent). The four selects are independent DOM elements — changing the provider in Scribe does not change it in the Setter, and vice versa. On reload every panel resets to Gemini. So: the **key** is shared app-wide and persistent per provider, but the **provider choice** is per-panel and ephemeral. (Scribe's panel also has a free-text model input, `scribeGeminiModelInput`, referenced at `10c-scribe-story-gen.js:156`; it does not appear in the current `03-views.html` either — the same dead-reference situation as the per-panel key inputs.)

**Model choice is also NOT persisted for text generation.** The model used is the model `<select>` value at call time, with hardcoded fallbacks: select value, else free-text input, else `grok-2` / `gpt-4o` / `gemini-flash-latest` per provider (`10c-scribe-story-gen.js:155-157`; the same pattern in `10e-setter-ai-byok.js` for both panels). The only model choice persisted anywhere is the narration TTS model (§7).

**Model discovery:** for Gemini, `queryAvailableModels` calls the live models list (`https://generativelanguage.googleapis.com/v1beta/models?key=…`, `10b-ai-byok-core.js:59`), keeps only models whose `supportedGenerationMethods` includes `generateContent`, and strips the `models/` prefix (`10b-ai-byok-core.js:56-73`). For Grok/OpenAI it returns the hardcoded `defaultModels` — no live discovery (`10b-ai-byok-core.js:71`). `populateModelOptions` fills the select, marks the first option "(Recommended)", and sorts Gemini's list so `gemini-flash-latest` is first and the preferred second model next (`10b-ai-byok-core.js:75-107`). Scribe overrides the Gemini defaults to `[gemini-flash-latest, gemini-3.7-flash, gemini-pro-latest]` with preferred second `gemini-3.7-flash` (`10c-scribe-story-gen.js:36-49`); Setter and the negotiation guide use the core defaults with preferred second `gemini-3.8-flash` (`10e-setter-ai-byok.js:49-53` and the negGuide key context).

**Hardcoded model remap + fallback cascade (Gemini):** in `streamTextGeneration`, an empty model, `gemini-2.0-flash`, or `gemini-flash-latest` is rewritten to `gemini-3.8-flash` (`10b-ai-byok-core.js:363-364`); the attempt list is `[effectiveModel] + fallbackModels`, deduplicated (`10b-ai-byok-core.js:366-367`); on HTTP 503/404 it retries with the next model. So the string `gemini-flash-latest` — still shown as "(Recommended)" in the HTML — never actually reaches the API under that name.

**Other hardcoded generation parameters:** temperature `0.7` for Setter/negotiation guide (`10e-setter-ai-byok.js`) and `0.9` for Scribe (`10c-scribe-story-gen.js`); Scribe's max-tokens come from a length budget (`10c-scribe-story-gen.js:117-139`, tokens clamped 8192–32768); Setter/negGuide pass no max-tokens, so the core caps Gemini at 8192 and OpenAI/Grok at 16384 (`10b-ai-byok-core.js`). Every generation gets a 120-second `AbortController` timeout (`10c-scribe-story-gen.js`, `10e-setter-ai-byok.js`).

**Safety settings (Gemini text + TTS):** all four `HARM_CATEGORY_*` are set to `BLOCK_NONE` — sexually explicit, harassment, hate speech, dangerous content (`10b-ai-byok-core.js:345-348` for text; `10d-scribe-tts-narration.js:176-179` for TTS audio). The app disables Gemini's safety filters on BYOK calls.

---

## 3. Existing sharing

**Within one origin, the key is already shared app-wide.** One localStorage key per provider; the dialog, all three panels, and narration all read/write the same three keys, and panels refresh on the `sx-ai-key-changed` event (§1). The panel copy states this explicitly ("one key works app-wide" — `10c-scribe-story-gen.js:150`, `10e-setter-ai-byok.js:211`, `10e-setter-ai-byok.js:769`).

**Across subdomains or views, nothing is shared.** There is no mechanism in the code that moves a key, a provider choice, or a model choice between origins:

- No `postMessage` sending of keys or settings (see §4 — the only `message` listener opens Scene Sentinel).
- No shared cookies for keys (the only cookie is the age-verified flag, §4).
- No shared IndexedDB (the only IndexedDB store holds warm-boot map SVGs, §4).
- No server-side key store; the keys never leave the browser except to the provider's own API endpoint.

**App / gate / guide / quickstart:** four separate HTML pages on the *same* origin — `/hosted/app.html` (the app, has all BYOK code), `/hosted/gate.html` (age gate, no AI), `/hosted/guide.html` (docs, no AI), `/hosted/quickstart.html` (no AI). Because they share an origin they share localStorage, so a key saved in the app is *readable* from the guide or quickstart page's origin — but those pages contain no BYOK code and never read the keys. Verified by grep: `byok|api_key|apiKey|sx_gemini|sx_grok|sx_openai` returns nothing in `site-tree/public_html/hosted/guide-assets/guide.js`, `hosted/quickstart-assets/quickstart.js`, `hosted/gate-assets/gate.js`, or `hosted/gate.html`. The guide and quickstart pages load only `/hosted/js/docs-skin.js` plus their own page script (script tags in the hosted HTML). The Setter→Scribe bridge (`window.__sxSendGuideToScribe`, `10e-setter-ai-byok.js`) copies guide text into Scribe's creative brief *within the same page/origin* only.

---

## 4. Origin isolation

**One shared folder serves every capades.io host; the app picks its skin from the hostname.** Stated in the loader comment (`app/js/skin-loader/03-taxonomy-loader-layout.js:1-22`): "`<prefix>.capades.io` loads that skin at boot, sexcapades.io (legacy) loads Sexcapades, and flex.capades.io / capades.io boot the default skin (Flexcapades)… The `?skin=` query param wins over the hostname."

The mapping (`skinForHostname`, `03-taxonomy-loader-layout.js:14-22`; mirrored in `app/js/skin-catalog.js:57-70`):

- `sexcapades.io` / `www.sexcapades.io` → `sexcapades`
- `flex.capades.io` / `www.flex.capades.io`, `capades.io` / `www.capades.io` → `flexcapades`
- otherwise the first hostname label is looked up in `HOSTNAME_TO_SKIN`, which is built from the skin catalog's `prefix` field (`app/js/skin-catalog.js:42-50`). The catalog (`app/js/skin-catalog.js:14-39`) lists 23 skins; relevant prefixes: `discourse` → `discoursecapades`, `meta-indaba` → `metaindabacapades`, `sage` → `sagecapades`, `fast` → `fastcapades`, `sex` → `sexcapades`, `flex` → `flexcapades`, plus one prefix per other skin.
- Unknown hosts default to `sexcapades`.
- `?skin=<id>` overrides the hostname (`skinFromUrl`, `03-taxonomy-loader-layout.js:50-58`).

**Each subdomain is a separate origin, and everything client-side is per-origin:**

| Store | Scope | Contents |
|---|---|---|
| localStorage | per-origin | BYOK keys, profiles, cast, narration settings, roster windows, gate pass |
| sessionStorage | per-origin (and per-tab) | UTM source, pair-engine state, Patreon OAuth verifier/state/token, launch file stash |
| IndexedDB (`sx_hypermap_db` / store `hypermap_cache`, `app/js/modules/03c-map-vault.js:213-216`) | per-origin | compressed warm-boot hypermap SVG per skin only — not keys, not profiles |
| Service worker (`/sw.js`, registered at `app/js/shell-head.js:152-154`, scope = origin root) | per-origin | precaches the app shell (`/`, `/hosted/gate.html`, `/hosted/app.html`, `/hosted/quickstart.html`, `/hosted/guide.html`, manifest, icons) |
| Cache Storage | per-origin | same shell assets |

**Service worker and cross-origin requests:** the fetch handler returns early for any request whose origin differs from the worker's own (`if (url.origin !== self.location.origin) return; // never cache third-party` — `site-tree/public_html/sw.js`). So Google/xAI/OpenAI API calls are never cached by the SW. Same-origin API/counter paths (`/hosted/counter.php`, `/counter.php`, `/hosted/api/*`) are network-first. Documents are network-first with cache fallback; assets are cache-first on the exact URL (query string included).

**postMessage:** the only `message` listener in the app is for `{type: 'sexcapades-open-sentinel'}` (`app/js/view-nav/02-view-menu.js:348`; built copy `app/js/view-nav.js:461`). It does **not** check `ev.origin` — it only checks `ev.data.type` — and its only effect is to open Scene Sentinel. The only outbound `postMessage` is the SW's `notificationclick` handler sending `{type: 'sexcapades-open-sentinel'}` to a *same-origin* client (`site-tree/public_html/sw.js`). There is no cross-origin messaging of keys, settings, or profile data anywhere in the code.

**Cookies:** the only cookie the app sets is `sexcapades_age_verified=1` (`site-tree/public_html/hosted/gate-assets/gate.js:314-323`): 1-year Expires + Max-Age 31536000, Path=/, SameSite=Lax, Secure on https. The `Domain` attribute is added **only** when the hostname is the legacy `sexcapades.io` (`; Domain=sexcapades.io`); on any `*.capades.io` host the cookie is host-only and invisible to sibling subdomains. (The comment at `gate.js:318-319` says the intent is to share the pass, but the code only sets Domain on sexcapades.io.) `document.cookie` is otherwise only *read* for this flag (`app/js/skin-loader.js:581`, `app/js/skin-loader/03-taxonomy-loader-layout.js:69`). No API key is ever in a cookie.

**Per-skin manifests/icons:** `setManifestForSkin` swaps `/manifests/<prefix>.json` and the apple-touch-icon per skin (`app/js/skin-loader/03-taxonomy-loader-layout.js:30-44`).

**Patreon OAuth is per-subdomain by construction:** the OAuth app registers 3 roots (`https://flex.capades.io/`, `https://sex.capades.io/`, `https://capades.io/`) plus 23 app pages (`/hosted/app.html` on each skin subdomain) as redirect URIs, and "a new skin subdomain needs its app-page URI added here AND on Patreon" (`app/js/skin-loader/05-roster-freemium.js:111-128`). The Patreon client ID is in the code (a public OAuth client id; the file comment says "Do NOT put a client secret anywhere in this file"). The access token is kept in **sessionStorage** (`SX_ROSTER_OAUTH_TOKEN_KEY`, `05-roster-freemium.js:468-469`); the PKCE verifier and state are also sessionStorage (`05-roster-freemium.js:433-434`).

---

## 5. Profiles

**Where profiles live:** `localStorage` key `sexcapades_2x_remembered_profiles` (`app/js/modules/09-profile-storage.js:5`), schema version 5 (`{v: 5, profiles: {…}}`), gated by a remember checkbox (`sexcapades_2x_remember_on`, `09-profile-storage.js:10-11`). In memory the profile state lives in the `02j-profile-state` module (profile records, names, ratings, notes, annotations, veils, etc.). **Per-origin** — a profile saved on `sex.capades.io` does not exist on `flex.capades.io` (or any other subdomain) unless the user moves it.

**How profiles move across subdomains today — only by explicit user action:**

- **Profile export** to a `.CapadesIO` JSON file (`app/js/modules/06a-export-renderers.js:838` — "Pure data with no scripts").
- **QR share codes / the numbered Sync card** (`app/js/modules/05c-share-qr.js`; `06a-export-renderers.js:155-171`). The share token is built from the profile by `sxEncodeShareToken(profileId, ratedNodeSet, includeNotes, …)` (`05c-share-qr.js:69`); it is base64url-encoded (padding stripped), chunked, and CRC32-checksummed (`05c-share-qr.js:148-177`). The QR encodes the profile only.
- **The `#share=` link** — a share link carrying the profile payload in the URL fragment, imported on open (`05c-share-qr.js:26-49`).
- **`?skin=`** carries only a skin selection across the age-gate round-trip, not profile data (`03-taxonomy-loader-layout.js:50-58`).

There is **no automatic cross-subdomain profile sync, no shared profile store, and no server-side profile store**. The code is explicit about the boundary: the converter pipeline notes sessionStorage is per-origin ("fragile file transport", `app/js/modules/06c-converter-pipeline.js:696`).

**Roster (freemium):** purchase windows live in localStorage `sexcapades_roster_windows` (`05-roster-freemium.js:40`, `05-roster-freemium.js:153`) — also per-origin.

**Analytics identity is also per-origin:** the anonymous UUID is generated once per origin (random v4 UUID via `crypto.getRandomValues`, `app/js/modules/02a-taxonomy-models.js:354-357`) and stored in localStorage `sexcapades_uuid` (read at `03-taxonomy-loader-layout.js:72`). So analytics cannot join the same user across subdomains by UUID either — each subdomain mints its own.

---

## 6. Additional providers

**Text generation: only Gemini, Grok, OpenAI.** A grep for `anthropic|claude|mistral|cohere|ollama|lm-studio|openrouter|together|perplexity` across the four BYOK modules and `03-views.html` returns nothing. No local model, no second Gemini path, no fallback provider is wired into the BYOK core.

**However, there is a built-in, non-BYOK provider path that is loaded but appears unused.** `app/js/firebase-ai-init.js` (ES module) hardcodes a Firebase config — `apiKey: "AIzaSyBIWyG1LQVhjXatvsDYPQipirowklMB5Q8"`, `authDomain: "sexcapades-8adb4.firebaseapp.com"`, `projectId: "sexcapades-8adb4"`, `storageBucket`, `messagingSenderId: "275514100407"`, `appId`, `measurementId` — initializes Firebase + Vertex AI, builds a **hardcoded `gemini-1.5-flash` model**, and exposes `window.SexcapadesGemini` with a `generateText(prompt)` method. It **is loaded on every app boot**: `<script src="js/firebase-ai-init.js" type="module">` in `app/html/09-tail.html:100`, `app/sexcapades-5.0.html:2183`, and the hosted `app.html:2183`.

**But no caller was found.** A grep for `SexcapadesGemini` across `app/js/` and `app/html/` returns only the definition file itself. So the Firebase/Vertex AI path is loaded on every boot and appears to be dead code — a hardcoded cloud API key plus an alternate provider path that bypasses BYOK entirely, with no callers in the app source. If it were ever called, usage would bill the `sexcapades-8adb4` Firebase project. I could not establish from the code whether it is intentionally dormant, legacy, or invoked from outside `app/js/` + `app/html/`.

**Narration's second engine** (browser SpeechSynthesis — device voices, free/offline) is the only non-cloud fallback in the app; see §7.

---

## 7. Multi-voice narration (Scribe, Phase 1)

**It uses the same BYOK Gemini key — no separate key.** The narration module reads the key from the (now-absent) key input or from localStorage via `core.getStorageKey("gemini")` — i.e. `sx_gemini_byok_api_key` — at `app/js/modules/10d-scribe-tts-narration.js:1317` (start narration), `:1035` (audition), and `:1591` (init). The live session receives the Gemini key specifically from Scribe: `10c-scribe-story-gen.js:195` passes `core.getStoredOrInputKey(keyInput, "gemini")` into `beginLiveSession(gemKey)`. So **even when the user picks Grok or OpenAI for text generation, narration always uses the Gemini key**.

**TTS models:** hardcoded list of five in `10d-scribe-tts-narration.js:24-33` — `gemini-2.5-pro-preview-tts` (default), `gemini-2.5-flash-preview-tts`, `gemini-3.8-flash-tts`, `gemini-3.8-flash-lite-tts`, `gemini-2.5-flash-tts` — augmented by live discovery of `-tts` models from the models API (`10d-scribe-tts-narration.js:36-56`). The chosen TTS model **is persisted** in localStorage `sx_scribe_narrate_model` (`10d-scribe-tts-narration.js:63` read, `:540` write, `:543` init). The per-chunk fallback chain is `[preferred, gemini-2.5-flash-preview-tts, gemini-2.5-flash-tts, gemini-3.8-flash-tts]` (deduplicated). Speed is persisted in localStorage `sx_scribe_narrate_speed` (`10d-scribe-tts-narration.js:93` read, `:100` write), clamped to 0.5–2.5.

**Voice casting (Phase 1):** a hardcoded catalog of **30 prebuilt Gemini voices with style qualities** (`SX_GEMINI_VOICES`, `10d-scribe-tts-narration.js:589-631` — e.g. Zephyr bright/clear, Puck upbeat/playful, Aoede breezy/warm). The narrator voice comes from the `#scribeGeminiVoice` select (`app/html/03-views.html:559-565`), which offers only **5** voices in HTML (Aoede selected by default, Kore, Fenrir, Puck, Charon) — and the narrator-voice choice is **not** persisted in localStorage (no read/write for it found). Per-character voices are auto-cast deterministically by an FNV hash of the lowercased character name (`sxHashSpeakerKey`), distinct per speaker, and explicitly "never keyed to stance" (`sxBuildCast`, `10d-scribe-tts-narration.js:853`; casting brief, `:882`).

**Persistent per-character assignments** live in localStorage `sx_scribe_cast_v1` (`SX_CAST_STORE_KEY`, `10d-scribe-tts-narration.js:633`) as JSON `{voices: {<lowercased name>: <voice>}}` — load `10d-scribe-tts-narration.js:636`, save `:643`, read `:648`, write `:652`. The cast panel (`sxRefreshCastPanel`, `:915`; `sxRenderCastList`, `:935`) lets the user override a voice per character (persisted), Recast (cycles to the next unused voice), and Audition a voice (plays a line via Gemini TTS, falling back to device speech). A reset button clears the whole store (`10d-scribe-tts-narration.js:1579-1582`, `sxCastSaveStore({voices:{}})`).

**Native Gemini multi-speaker was investigated and set aside for Phase 1:** "capped at exactly two speakers and takes one request per script, which cannot drive the streaming sentence pipeline or casts of 3+" (`10d-scribe-tts-narration.js:582-584`). Phase 1 instead does **per-turn sequencing**: the script is parsed into speaker turns (`sxParseNarrationScript`), each turn is chunked (~80–700 chars, sentence-aligned), and turns are spoken in sequence with that speaker's voice through the same streaming pipeline (`narrateMultiCastGemini`, `10d-scribe-tts-narration.js:1078`), with a 0.35s beat between speakers. The live narrator registers speakers incrementally on first sight and keeps their voice for the session (`createLiveStoryNarrator`).

**Fallbacks:** if Gemini TTS fails for a chunk, it tries the next TTS model, then falls back to browser SpeechSynthesis (device voices, round-robin by cast index with pitch variation — `sxSpeakBrowserLine`). The engine select `#scribeNarrateEngine` (`03-views.html:547-549`) offers "Gemini Voice (AI Studio)" or "Device Speech (Free / Offline)"; the browser engine uses only device voices (`narrateMultiCastBrowser`). The live narrator also falls back to SpeechSynthesis per chunk.

**Bridge:** `window.__sxScribeNarrate` (`10d-scribe-tts-narration.js:1529`) exposes `parseScript`, `buildCast`, `buildCastingBrief`, `voiceCatalog`, `setSpeakerVoice`, `getStoredVoice`, `currentCast`, `refreshCastPanel`, `chunksPlayed`, `mode`, `audioState`, `populateTtsModelOptions`, `ensureAudioCtxRunning`, `getPlaybackState`, `beginLiveSession`, `feedLiveChunk`, `finishLiveSession`, `resetNarrationState`.

---

## 8. Key / token exposure audit

**In a URL — YES, for Gemini.** The Gemini key is sent in the URL query string (`?key=`) on every Gemini call:

- models-list GET — `10b-ai-byok-core.js:59`; `10d-scribe-tts-narration.js:36`
- stream endpoint — `10b-ai-byok-core.js:374`; `10d-scribe-tts-narration.js:266`, `:1137`, `:1358`
- unary endpoint — `10d-scribe-tts-narration.js` (audition and multi-cast unary fallbacks)

Grok/OpenAI keys go in the `Authorization: Bearer` header (`10b-ai-byok-core.js:280`), **not** the URL. Consequences of the query-string key: it is visible to Google's servers (expected — it is their API), to browser devtools, and to any MITM proxy; it is **not** added to browser history (`fetch` creates no history entries) and **not** cached by the service worker (the SW skips cross-origin requests, §4). Whether the browser's own HTTP cache retains the models-list GET is not determinable from this code (it depends on Google's response `Cache-Control` headers).

**In a log call — NO key found.** `console.log` calls print the endpoint, provider, and model — never the key (`10b-ai-byok-core.js:259`, `:378-385`; `10d-scribe-tts-narration.js:1360` "Selected TTS model … voice:"). `__sxErrLog` is `console.warn` only (`app/js/shell-boot.js:358`; the head stub queues to `window.__sxErrQueue`, `app/js/shell-head.js:6-7`, drained at `app/js/shell-boot.js:359`). No remote error logging exists. API error messages surfaced to the status line come from the provider and do not contain the key.

**In analytics — NO.** Events to `/hosted/api/collect.php` carry `action`, an anonymous UUID (`sexcapades_uuid`), `event_type`, `skin`, `elapsed_seconds`, `topic_count`, `utm_source`, and (opt-in survey contribution only) fetish names (`app/js/modules/08-ui-wiring.js:180-205`; `app/js/modules/02a-taxonomy-models.js:372-470`; `app/js/modules/03d0-outline-state.js:720-745`). No API keys. Analytics is always-on by owner ruling (`02a-taxonomy-models.js:405-412`) and fires on `sexcapades.io`, `capades.io`, and `*.capades.io` (hostname guard, `02a-taxonomy-models.js:440-441`), deduplicated per session via sessionStorage.

**In an export — NO.** Profile export (`.CapadesIO` JSON, `app/js/modules/06a-export-renderers.js:838`), the QR share token (`sxEncodeShareToken`, `05c-share-qr.js:69` — built from the profile's rated nodes + optional notes), and the `#share=` link carry profile data only. The BYOK keys are separate localStorage keys and are not part of the profile object; no export/share code path references the BYOK key names (verified by grep for `sx_gemini_byok_api_key` / `sx_grok_byok_api_key` / `sx_openai_byok_api_key` in the export/share modules — no matches).

**In a cookie — NO.** The only cookie is `sexcapades_age_verified=1` (§4). No keys in cookies.

**In the page/DOM:** the key sits in the dialog's password input value while the dialog is open (`loadSavedKey` fills it, `10b-ai-byok-core.js:122-133`; input is `type="password" autocomplete="off"`, `03-views.html:684`). The status line never shows the key — only "API key saved locally on your device." / "API key verified & ready!" (`10b-ai-byok-core.js:118-133`, `:155-165`).

**Revocation flow** (recap from §1): dialog Clear removes the selected provider's key from localStorage on the current origin only (`10b-ai-byok-core.js:174`); replacement is save-over; there is no in-app provider-side revocation — a compromised key must be revoked at the provider console.

**Other credentials in the code (for completeness):** the Patreon OAuth access token lives in **sessionStorage** (`SX_ROSTER_OAUTH_TOKEN_KEY`, `app/js/skin-loader/05-roster-freemium.js:468-469`), with the PKCE verifier/state also in sessionStorage (`:433-434`); the Patreon client ID is a public OAuth client id in the same file (no client secret present). The Firebase config in `firebase-ai-init.js` contains a hardcoded Firebase API key (see §6).

---

## 9. What could NOT be established from the code

- Whether the Firebase/Vertex AI path (`app/js/firebase-ai-init.js`) is intentionally dormant, legacy, or invoked from outside `app/js/` + `app/html/` (e.g. a test harness, bookmarklet, or the Playwright fleet). No callers exist in the app source.
- Whether the browser's own HTTP cache retains the Gemini models-list GET (with `?key=`). That depends on Google's response `Cache-Control` headers, not on this code.
- Whether the hosted/bundled copies under `site-tree/public_html/hosted/app-assets/` are byte-identical to the current source at this commit. I cited source files; the bundle is generated by the packager and I did not diff it.
- Live runtime behavior of the per-panel provider selects (each panel reads its own select; I verified the code paths, not the live behavior in a browser).
- Whether any BYOK key is present in any real user's live localStorage. I inspected code only — no live browser state was examined.
- The roster's full storage shape beyond the windows key (`sexcapades_roster_windows`) and the OAuth token in sessionStorage; I did not trace every roster field.

---

## Appendix — localStorage / sessionStorage / cookie / IndexedDB inventory

**localStorage (all per-origin):**

| Key | Contents |
|---|---|
| `sx_gemini_byok_api_key` | Gemini BYOK key, plaintext (§1) |
| `sx_grok_byok_api_key` | Grok BYOK key, plaintext (§1) |
| `sx_openai_byok_api_key` | OpenAI BYOK key, plaintext (§1) |
| `sx_scribe_narrate_model` | TTS model choice (§7) |
| `sx_scribe_narrate_speed` | narration speed (§7) |
| `sx_scribe_cast_v1` | per-character voice assignments, JSON (§7) |
| `sexcapades_2x_remembered_profiles` | profiles, schema v5 (§5) |
| `sexcapades_2x_remember_on` | remember-profiles flag (§5) |
| `sexcapades_uuid` | anonymous analytics UUID (§5) |
| `sexcapades_age_verified` / `sexcapades_age_verified_at` | gate pass + timestamp (§4) |
| `sexcapades_roster_windows` | roster purchase windows (§5) |
| `sexcapades-layout-savedDefaults` / `-liveSettings` / `-branchOrder` | layout settings |

**sessionStorage (per-origin, per-tab):** `sexcapades_utm_source`; `sx_launch_hypermap_files`; `sx_hypermap_warm_boot_v1`; pair-engine state key (`05-0-pair-engine.js:450-458`); Patreon OAuth verifier / state / access token (`05-roster-freemium.js:433-434`, `:468-469`).

**IndexedDB (per-origin):** `sx_hypermap_db` / store `hypermap_cache` — warm-boot hypermap SVG per skin only (`03c-map-vault.js:213-216`).

**Cookie (only one):** `sexcapades_age_verified=1` — 1-year, Path=/, SameSite=Lax, Secure on https, `Domain=sexcapades.io` only on the legacy host, otherwise host-only (`gate.js:314-323`).
