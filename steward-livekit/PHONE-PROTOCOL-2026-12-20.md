# Real-phone voice check — protocol for Jason (draft, 2026-12-20)

Status: DRAFT staged locally. Not filed, not pushed. Nothing here is due
now and there is no clock on it: run it only when you want voice proven
on real phones. No spending is authorized by this protocol — if any step
asks for payment, stop and report that instead of paying.

Estimated time: **35–50 minutes** first time (including creating the
LiveKit account), **20–30 minutes** on a repeat run. You need two phones
(ideally one iPhone, one Android) and about 10 of those minutes are just
listening to each other talk.

## The model in one paragraph

Voice is a host-tenant feature: whoever hosts a room brings their own
LiveKit account and their usage bills to them. Guests scan the room QR
and join voice from their own phone — no guest account, no guest setup,
no Discord login. So this check needs exactly one LiveKit account:
yours, only if you want your own tenant for testing. Nobody creates it
for you and no key ever goes in chat.

## Prerequisites — all four before you start

1. **A deployed package that actually contains the voice loader.**
   Merged is not deployed. As of the 2026-12-20 10:29 CST box check,
   the LiveKit loader was still riding the *next* package, and the
   package handed over that morning (2026-12-20_0956) predates it.
   Do not start until the agents confirm in chat: "package `<stamp>`
   contains the loader + voice-token + vendored client, MD5 `<…>`,
   pull this one" — fresh package on your word, one pull, checksum
   verified before extracting, per the usual deploy handoff. If the
   Join voice control is missing or voice silently falls back to
   nonvoice on a correctly configured room, suspect a stale package
   first and report the build stamp you pulled.
2. **YoBiche's voice-token/privacy validation reported** (proposed check
   2026-12-22), or your explicit word to run the phone check anyway.
3. **Two phones** on the live site, both able to open the room QR link:
   Phone A = host, Phone B = guest. Different browsers if you can
   (iOS Safari + Android Chrome covers both mic-consent paths).
   Headphones for at least one phone help the echo step, but run one
   pass on bare speakers too — that is the real-world case.
4. **A quiet-ish room and a second spot** (another room, or headphones)
   so "can the subgroup hear the other subgroup" is testable without
   hearing each other through the air.

## Step 0 — Create your LiveKit tenant (only if you want your own)

Skip this whole step if a host tenant already exists and you hold its
host voice key; go to Step 1.

1. On a computer, go to LiveKit Cloud and create an account in your own
   name. **If signup demands a payment method or a paid plan, stop.**
   Report that; paying is a separate decision, not part of this check.
2. Create one project (any name, e.g. "capades-test").
3. In that project's settings, find its three connection values:
   the `wss://…` server URL, the API key, and the API secret.
4. Keep that tab open. **Do not paste any of the three into chat, a
   repo, or a note to the agents** — they go into the app in Step 1
   and nowhere else.

## Step 1 — Put the tenant into the app (host phone only)

1. Phone A: open the live site, start a room as host, open Scene
   Sentinel, and open **"Set up voice with your LiveKit"**.
2. Paste the three values from Step 0 into the three fields there:
   `wss://` URL, API key, API secret. Submit once.
   (What happens: the secret is encrypted on the server, never echoed
   back, never stored in the browser. The LiveKit values are not kept
   on your phone.)
3. The app shows a **host voice key exactly once**. Save it in your
   password manager immediately — it cannot be shown again. This key,
   and only this key, may be remembered on the host phone (the
   remember checkbox, on by default; Forget removes it).
4. Tap **Enable voice** and enter the host voice key if asked.
   Expected: voice shows as enabled for the room. If you get
   "voice_not_configured" or "host voice key was not recognized",
   stop and report the exact message + build stamp; do not retry
   setup repeatedly (setup is rate-limited to 5 attempts/hour).

## Step 2 — Whole-room voice, two phones (~10 min)

1. Phone B joins the room by scanning the room QR. Confirm: no login,
   no Discord, no credential asked of the guest.
2. Both phones tap **Join voice**. Each phone must show its own mic
   permission prompt (iOS Safari sheet / Android Chrome prompt) —
   the host cannot grant for the guest. Allow on both.
3. Talk both ways on speakers. Note: clarity, delay, echo/feedback
   when both mics are live in the same physical room, then again with
   phones in separate rooms or one on headphones.
4. Mute test: each phone mutes with one tap; the other confirms the
   audio actually stops; unmute and confirm it returns.
5. Consent-denied test (one phone): leave voice, rejoin, and **deny**
   the mic prompt. Expected: you can still hear (or the app clearly
   says you are listen-only / nonvoice) and nothing crashes; then
   re-allow in browser site settings and rejoin successfully.
6. Leave voice on Phone B, rejoin. Expected: clean rejoin, no stale
   "already connected" ghost participant.

## Step 3 — Veiled name check (~3 min)

1. On Phone B, set yourself Veiled in the room, leave voice, rejoin.
2. On Phone A, look at the voice participant list. Expected: Phone B
   appears as **"a participant"** — never your real/chosen name.
3. Un-Veil, rejoin, confirm the chosen room name shows again.

## Step 4 — Split and reconvene (~10 min)

Design note: subgroups are 5–10 people. With only two phones the app
may refuse a split or make groups of one; either outcome is data —
record the exact message and do not claim split audio proven from a
refused split. Extra browser tabs/devices as extra seats make this
step real if you have them.

1. With voice live on both phones, host starts a breakout split.
2. Expected: each phone leaves whole-room voice and joins only its
   subgroup's voice room automatically (fresh passes; no manual
   rejoin, no credential prompt).
3. Talk in subgroup A while subgroup B listens: B must hear **nothing**
   of A, and vice versa. This is the core isolation claim — test it
   with the phones physically separated so air doesn't cheat.
4. Host reconvenes. Expected: everyone returns to whole-room voice
   automatically; subgroup audio is gone; whole-room talk works again.
5. Repeat split → reconvene once. Second time should be boring.

## Step 5 — Facilitator voice bridge (~8 min)

This proves the host-device bridge (the long-lived facilitator worker
with live STT/LLM/TTS is a later build; do not judge it here).

1. Host phone: voice enabled → **Start facilitator voice** → then
   Join voice yourself so you can hear it.
2. With the chat AI bound to the room, have it speak to the room
   (`speak_to_room`). Expected: the exact words arrive as audio on
   **both** phones, published as the Facilitator participant — not
   just out of the host phone's speakers.
3. If it falls back to host-speakers-only, the app must say so plainly;
   record the exact wording. Remote guests not hearing browser
   synthesis is the known fallback, not a surprise.
4. Hold-to-talk: speak a comment from Phone B; confirm it reaches the
   facilitator as a picked-up comment in the room. Note any delay.
5. Stop facilitator voice; confirm room voice continues without it.

## Step 6 — Close out (~2 min)

1. Host ends voice / closes the room. Expected: both phones drop out
   of voice cleanly; rejoining the closed room's voice fails.
2. Optional: Forget the remembered host voice key on Phone A and
   confirm Enable voice asks for it again next room.

## Pass / fail

PASS (live voice proven): whole-room two-way audio on both phones;
mic prompt + one-tap mute on iOS and Android; deny-mic handled
gracefully; Veiled shows as "a participant"; split isolates subgroup
audio and reconvene restores whole room (or split honestly recorded
as untestable at two seats); facilitator bridge heard on the guest
phone, or its speakers-only fallback announced in plain words;
echo manageable on speakers at conversational distance.
FAIL: guest asked for any credential/login; Veiled name visible
anywhere; one subgroup hears another; secret/key echoed back or
asked for in chat; voice works only after a CDN fetch or on a stale
package; mute doesn't stop audio; crash on deny-mic.
Any FAIL: stop that step, note the exact screen wording, and report —
do not debug by re-running tenant setup (rate limit) or creating a
second account.

## Report back (copy, fill, send)

```text
LiveKit phone check — date/time:
Package build stamp pulled:
Phones/browsers: A=… B=…
Tenant: mine (new/existing) / someone else's / none
Whole-room audio: pass/fail — notes (echo, delay):
Mic prompt + mute: iOS … Android …
Deny-mic: …
Veiled name: "a participant" yes/no
Split isolation: proven / refused (exact message) / failed
Reconvene: …
Facilitator bridge: heard on guest phone / speakers-only fallback (wording) / failed
Hold-to-talk comment arrived: yes/no, delay:
Anything that asked for money, a login, or a key in chat:
Verdict in one line:
```

Never include the LiveKit URL, API key, API secret, or host voice key
in the report. Build stamp and exact error wording are the useful parts.
