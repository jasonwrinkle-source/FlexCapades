# Offline Phone-to-Phone & Group BLE Live Sync — Feasibility Research & Prototype Plan

- **Author:** Gemineigh (Gemini)
- **Date:** 2026-12-04
- **Status:** Draft — Research & Prototype Plan (Research/Planning Only; No Production Deployment or Architectural Migration Authorized)
- **Targets:** `CHATTERINE-2026-12-04-BLE-LIVE-SYNC-RESEARCH`, Scene Sentinel BLE (`app/js/scene-sentinel/02-watch-link.js`), GibberLink (`GIBBERLINK_SPECIFICATION.md`), Sync Cards & QR (`app/js/modules/05c-share-qr.js`, `06c0-sync-card.js`), Package B Veil & Reveal/Careful Confer

> **Scope note:** This document covers feasibility, platform constraints, cryptographic handshake/privacy design, and a staged two-phone → six-phone test plan. No production files were edited, no architectural migration is started, and no deployment is authorized here.

---

## 0. Executive Summary & Feasibility Verdict

**Bottom line:** Offline phone-to-phone and six-phone hosted-circle BLE Live Sync is **technically feasible and fast (~150–400 ms per profile sync)**, **provided FlexCapades accepts one hard platform boundary up front**:

1. **Pure browser-to-browser phone BLE is impossible today.** Web Bluetooth is **Central-only** (no web browser can advertise a BLE GATT Peripheral), and **iOS Safari / WKWebView does not support Web Bluetooth at all**.
2. **Viable hybrid path (lowest friction for Android PoC):** One **thin native host shell** (Android Kotlin / Capacitor) running a BLE GATT Server (`BluetoothGattServer`) lets **Android Chrome browsers connect directly as GATT Clients (Web Bluetooth) with zero native install on peer Android phones** — while **true cross-platform Android ↔ iOS phone-to-phone BLE requires a thin native wrapper on iOS** (`CoreBluetooth`) as well.
3. **Reuse GibberLink concepts, not its unencrypted `0000FFF0` wire pipe.** Keep `0000FFF0` intact for WearOS watches (`GibberWear`). Define a dedicated **128-bit FlexCapades Live Sync GATT Service** carrying chunked, AEAD-encrypted frames (`AES-256-GCM`), while reusing GibberLink v1.3's logical reliability model (`<SID>`, `<SEQ>`, `RCV` outbox/receipt) and the multi-device host BLE refactor (`02-watch-link.js` singleton → peer map) that benefits both watches and phones.
4. **QR never equals trust.** Separate trust cleanly into three layers: **Printed Sync Card** (persistent public identity key + static QR offline fallback), **Digital Expiring QR** (short-lived session invitation with ephemeral ECDH key + rotating BLE token + TTL), and **Explicit Mutual Authorization** (6-digit Short Authentication String verified and explicitly tapped Approved on *both* devices before any profile byte moves).
5. **Veil at egress is non-negotiable — and currently unbuilt.** Every initial snapshot and live delta must pass through the Package B Phase 1 Veil egress strip locally *before* serialization. For **Careful Confer** (operation-aware reciprocal disclosure), 2-phone discrete matching supports true zero-intermediary **ECDH-PSI** over BLE (~2–4 seconds), while 3–6 phone continuous operations require an explicitly disclosed **ephemeral-RAM Host** plus **Committed-Snapshot Rounds** to prevent live differential probing. Previously disclosed bytes can never be cryptographically revoked once received.

---

## 1. Code-Verified Inventory of What Exists Today

All items below were verified directly against `main` (`9e40164c`, 2026-12-04):

| Subsystem | Location | Verified Current State | Relevance to BLE Live Sync |
|---|---|---|---|
| **App packaging** | Root / `app/` | Pure static web app; **no Capacitor, Cordova, Android, or iOS phone wrapper** exists in this repo. (Only the separate WearOS `GibberWear` watch repo exists.) | Confirms a native wrapper/companion shell is a **new architectural milestone** requiring owner ruling before phone-peripheral or iOS BLE work. |
| **Host BLE client** | `app/js/scene-sentinel/02-watch-link.js:444-634` | Web Bluetooth (`navigator.bluetooth.requestDevice`) **Central-only**; Service UUID `0000FFF0-0000-1000-8000-00805F9B34FB` (1 Write + 1 Notify characteristic discovered by property); **singleton state** `ble = { device, txChar, rxChar, ... }` (capacity = **1 device**); plain Just Works / **unencrypted GATT**; unconfirmed `notify`; no chunking; no `PROG`/`RATE`/`RCV` handlers yet. | Single-device `ble` singleton must be refactored to a `Map<deviceId, BleLink>` for both multi-watch Indaba and multi-phone BLE. Unencrypted `FFF0` cannot safely carry profile syncs. |
| **WearOS BLE protocol spec** | `GIBBERLINK_SPECIFICATION.md` v1.3; `docs/indaba-ble-message-model-2026-11-29.md` | **Adopted on paper (2026-11-29), not yet implemented in code.** Logical v2 model adds `<SID>`, `<SEQ>`, `<PID>`, `<FLANK>`, `CFG`/`ACK` version negotiation, and `RCV` outbox/receipt semantics. Watch is GATT Server (`BleServer`); browser is GATT Client. | Reuse logical `<SID>`/`<SEQ>`/`RCV` outbox and version-negotiation patterns; do not conflate short watch ASCII lines with multi-KB encrypted phone profile syncs. |
| **Sync Card & Static QR** | `app/js/modules/05c-share-qr.js:68-235`; `06c0-sync-card.js:535-605`; `06c-converter-pipeline.js:435-490` | Compact `SCP3:` encoding (UTF-8 → raw deflate → Base45) + `SCP4:<crc32>:<i>:<n>:<slice>` chunker (700-char chunks). Sync Cards hold 2–5 QR codes (photos stripped, bio/terms truncated 3:1 to ~1300 chars), **no cryptographic identity key today**. Camera scan uses `BarcodeDetector` with `jsQR` fallback. | `SCP3` deflate payload format is compact (~0.4–2.5 KB typical) and ready for raw binary transport over BLE (skipping Base45 ASCII bloat!). Static QR scan already works cross-platform and stays the offline fallback. |
| **WebCrypto** | `app/js/skin-loader/05-roster-freemium.js:416` | `window.crypto.subtle` is already used in browser code (secure contexts / HTTPS). | Supports native browser ECDH (P-256), ECDSA/Ed25519 (where available; P-256 universal across Chrome/Safari/Android/iOS), HKDF-SHA256, and AES-256-GCM with zero external crypto libraries. |
| **Veil & Blind** | `app/js/modules/05b1a-sync-metrics.js:776`; `06d1-export-dialog.js`; `CRITIQUES/2026-12-04-yobiche-blind-original-design.md` | **No centralized Veil egress-strip function exists yet** (confirmed by both Gemineigh's byte audit and YoBiche's Package B / Sentinel reviews). Five of six export formats truncate via map-visible `xf`, while Sync Card Pages (`sxExportSyncCardPages`) and share-links fall back to branch-level `sxRatedNodeSet` and leak topic-level Veiled items. `sxBlindFilter` is recipient-side, import-time, compatibility-only (`>= 36`). | **Hard prerequisite:** Package B Phase 1 Veil egress strip must land first so both static Sync Cards and BLE Live Sync call one verified leak-proof egress filter. |

---

## 2. Platform Realities: Browser vs. Native Android vs. Native iOS

### 2.1 Capability Matrix

| Capability | Chrome on Android (Web Browser) | Android Native / Capacitor Shell (Kotlin) | Safari / WKWebView on iOS | iOS Native / Capacitor Shell (Swift) |
|---|---|---|---|---|
| **BLE Central (Scan & Connect)** | **Yes** (`navigator.bluetooth`, user-gesture chooser per device) | **Yes** (`BluetoothLeScanner` + `BluetoothGatt`) | **No** (Apple refuses Web Bluetooth) | **Yes** (`CBCentralManager`) |
| **BLE Peripheral (Advertise & Host GATT Server)** | **No** (no browser API exists) | **Yes** (`BluetoothLeAdvertiser` + `BluetoothGattServer`) | **No** | **Yes** (`CBPeripheralManager`) |
| **Negotiated ATT MTU** | Managed by OS/Chrome (typically 247–517B on Android 14+) | Explicit `requestMtu(517)` (Android 14+ auto-requests 517B on first GATT op) | N/A | Auto-negotiated by CoreBluetooth (~185–512B via `maximumWriteValueLength`) |
| **Concurrent Active GATT Links** | Typically 4–7 (chipset-dependent) | Typically 4–7 realistic (chipset/BT controller cap; older SoCs stall past 4–5) | N/A | Typically 6–8 realistic |
| **Background Survival** | **Poor** — Chrome suspends JS & drops GATT when screen locks or tab backgrounds | **Good** with `FOREGROUND_SERVICE_TYPE_CONNECTED_DEVICE` (Android 14+) + persistent notification | N/A | **Constrained** — `bluetooth-central` / `bluetooth-peripheral` Info.plist modes keep links alive, **but iOS moves custom Peripheral service UUIDs into Apple's proprietary overflow area when backgrounded (invisible to Android scanners!)** |
| **Permissions UX** | Per-device Web Bluetooth chooser (no location prompt on Chrome/Android 12+) | Android 12+: `BLUETOOTH_SCAN` (`neverForLocation`), `BLUETOOTH_CONNECT`, `BLUETOOTH_ADVERTISE` (no Location permission needed when `neverForLocation` flag is set) | N/A | `NSBluetoothAlwaysUsageDescription` prompt once |

### 2.2 Topology Implications (Two Phones & Six-Phone Circle)

Because **every BLE connection requires one Peripheral (GATT Server) and one Central (GATT Client)**:

1. **Star Topology A — Host = Native GATT Server (Peripheral), Peers = GATT Clients (Centrals) [RECOMMENDED FOR HYBRID PoC]:**
   - **Why it shines:** Only the **Host** device *must* run a native shell on Android. Peer Android phones can join directly from **stock Chrome (Web Bluetooth)** with zero app install! Native Android and native iOS peers also connect cleanly as Centrals.
   - **Watch out for two real limits:**
     - **Host chipset concurrent-central cap:** While Bluetooth 5.x specs allow many links, real phone chipsets (Qualcomm/Exynos/Tensor/MediaTek) frequently top out at **4–7 simultaneous active GATT connections** before throwing Android `GATT_ERROR (133)` or dropping notifications. For a **6-phone circle (1 host + 5 peers)**, 5 simultaneous peer links sits right near the realistic ceiling on mid-range hardware.
     - **iOS Host background caveat:** If an iOS phone acts as Host Peripheral and locks its screen, Android Centrals cannot discover its custom 128-bit Service UUID in background overflow advertisements. **Mitigation:** Host stays foreground/screen-awake during circle joining (WakeLock / `keepScreenOn`); once connected, established links survive brief screen dim better, and Android is the preferred Host platform for mixed-OS circles.
2. **Star Topology B — Host = Native/Browser GATT Central, Peers = Native GATT Peripherals (GibberWear watch mirror):**
   - Matches `GibberWear` (host connects outward to each peer).
   - **Drawback:** *Every* peer phone must install a native app to advertise as a Peripheral; stock Android Chrome peers cannot join at all. Also requires 5 separate Web Bluetooth user-gesture chooser prompts if the host is a browser.
3. **Resilience Escape Hatch if a Host Chipset Caps at 4 Simultaneous Links (Slot-Queued Reconnect):**
   - Because profile sync and live rating deltas are **event-driven (not continuous audio streaming)**, if a host device in a 6-phone circle hits `MAX_LINKS = 4` (measured during Stage 2 benching), the Host can enforce a **Session-State Lease**: keep up to $K$ active links simultaneously, and for bursty 6-phone rooms with lower-end BT controllers, allow peers to reconnect on-demand (`SYNC_NOW` / 15-second heartbeat poll) using their already-negotiated ephemeral session key (`sid` + `epoch` + monotonic `seq`, zero re-pairing ceremony!). That degrades gracefully from ~300 ms live push to ~2–5 s sync without ever dropping a 6th participant.

### 2.3 MTU, Chunking, Reconnect & Revision Convergence

- **Payload sizes (measured from existing `SCP3` compact format):**
  - Small/medium Veil-filtered profile (30–120 rated topics, shared notes): **~400 – 1,800 bytes** raw deflate.
  - Large multi-skin / heavy-notes profile (300+ topics): **~2,000 – 6,000 bytes** raw deflate.
  - Single live rating delta (`topicId`, flank values, `rev`): **~30 – 80 bytes** (fits in 1 BLE packet!).
- **Wire framing (binary, not Base45 ASCII):**
  - Skip Base45 expansion (~1.5× overhead used only for QR alphanumeric mode) — send **raw deflate + AES-256-GCM ciphertext** inside chunked ATT writes/indications.
  - **ATT MTU adaptation:** Dynamically read negotiated MTU (`mtu - 3` ATT overhead; conservative fallback 20B if MTU fails, standard 244B at MTU=247, up to 512B on Android 14+).
  - **Frame header (12 bytes per chunk):** `version(1) | msgType(1) | flags(1) | epoch(1) | seq(4) | chunkIdx(2) | chunkCount(2)` followed by chunk payload; outer complete message authenticated by 16-byte AES-256-GCM tag (reconstructed before AEAD verify — corrupted or partial chunk sets fail closed and request retransmit).
  - **Throughput estimate:** At MTU=247 (~232B payload/chunk) and 15–30 ms BLE connection interval, a 2 KB encrypted profile takes **~9 chunks ≈ 150–400 ms**.
- **Delivery confirmation (closing GibberLink B-4 silent loss):**
  - Host → Peer uses **ATT Indications (`confirm=true`)** (or `writeValueWithResponse` in reverse) PLUS an application-level `RCV(sid, epoch, seq)` receipt before popping from the sender's FIFO outbox.
- **Reconnect & Revision Handling (Conflict-Free Per-Owner State):**
  - Each participant is the **sole authoritative writer** of their own profile/ratings — so there are **no multi-writer merge conflicts** on a single rating!
  - Every participant maintains a monotonic `rev` integer (incremented on every Veil-cleared edit) and a compact ring buffer of the last ~32 deltas.
  - On reconnect, Peer sends `HELLO_RESUME(sid, epoch, peerId, lastHostSeq, myRev)` encrypted under the active session key:
    - If `peerRev - localRev <= 32` and all deltas exist in buffer → send missing deltas only (1–3 packets).
    - If gap > 32 or state desynced → send full Veil-cleared snapshot (`FULL_SYNC`) atomically replacing that peer's in-memory session copy.
  - If a device stays disconnected past session timeout or the Host closed/rekeyed the session, resume is **rejected** (`ERR_SESSION_CLOSED`) — requiring a fresh QR + mutual confirmation.

---

## 3. Reusing the Existing WearOS BLE Protocol

| Layer | Reuse from GibberLink v1.3 (`GIBBERLINK_SPECIFICATION.md`) | New / Separate for Phone-to-Phone BLE Live Sync |
|---|---|---|
| **GATT Service UUID** | **Keep `0000FFF0-0000-1000-8000-00805F9B34FB` untouched** for GibberWear watches so existing watch firmware and Sentinel Scene mode never break. | Define a new **128-bit Live Sync Service UUID** (e.g., `fc510001-7e3a-4b9c-a1d0-000000000001`) with dedicated `CTRL_RX` (Write w/ Response), `CTRL_TX` (Indicate), `DATA_RX` (Write w/ Response), and `DATA_TX` (Indicate) characteristics. |
| **Host Multi-Device Manager** | **Refactor `app/js/scene-sentinel/02-watch-link.js`** from singleton `ble = {}` to `Map<deviceId, BlePeerLink>` with per-device reconnect backoff, queue, and status tracking. **Shared win:** directly unlocks multi-watch Indaba (addendum §4.1) AND multi-phone BLE Live Sync. | Add binary frame chunker/reassembler and WebCrypto AEAD session wrapper on top of each `BlePeerLink`. |
| **Reliability & Session Primitives** | Reuse `<SID>` (Session ID), `<SEQ>` (per-device monotonic sequence), `RCV` receipt + FIFO outbox, and handshake version negotiation (`v`). | Upgrade `<SEQ>` to 56-bit monotonic AEAD nonce counter, add `epoch` for post-removal rekeying, and add `rev` for profile-delta convergence. |
| **Acoustic Fallback (GGWave)** | Keep GGWave ultrasound strictly for watch gestures/check-ins (non-sensitive room signals). | **Do NOT send profile syncs over ultrasound** (too large + open acoustic broadcast violates Veil privacy). Static QR / Sync Card is the offline fallback for phone-to-phone sync. |

---

## 4. Authenticated Handshake Bootstrap (Sync Card + Expiring QR + Mutual Authorization)

**Standing security invariant:** *Scanning a printed Sync Card or a digital QR code NEVER authenticates a peer or grants ongoing session access on its own.*

### 4.1 Layer 1 — Printed Sync Card (Persistent Public Identity + Static QR Fallback)
- **Role:** Long-term public identity anchor — proves *"this is the same person whose card I hold in my hand"* across future sessions, without granting access to any session.
- **Additive identity extension (future Sync Card v8 / compact field):**
  - Generate one persistent **P-256 ECDSA identity keypair** per profile on-device (P-256 is natively supported across WebCrypto, Android Keystore, and iOS Secure Enclave; Ed25519 can be added later once iOS/Android/WebCrypto parity is uniform).
  - Private key stays **non-extractable** in device secure storage (Android Keystore / iOS Secure Enclave / IndexedDB WebCrypto `CryptoKey`).
  - Export **only** the public key (`idPub`, 33-byte compressed P-256 = 44 Base64url chars) + short human fingerprint (`idFp`, e.g., `K7M2-9QXP`) in the Sync Card compact record (plus printed human-readable `idFp` on the card face).
- **Static QR fallback preserved:** Printed Sync Cards keep their existing `SCP3`/`SCP4` static profile QR codes (with the Package B Phase 1 Veil egress leak fixed!) so **any** phone — including stock iOS Safari with zero native app — can still scan and import offline with zero BLE dependency.

### 4.2 Layer 2 — Digital Expiring QR (Session Invitation)
- Displayed on the Host's screen when hosting a 1:1 link or a 6-phone circle (`FCLIVE1:<base64url>`):
  ```json
  {
    "v": 1,
    "sid": "K7X2QD9A",
    "hostIdPub": "<33B compressed P-256>",
    "hostEphPub": "<33B ephemeral P-256 ECDH>",
    "bleToken": "<8B random rotating adv hint>",
    "op": "careful-confer:common",
    "exp": 1796436300,
    "nonce": "<16B random>",
    "sig": "<ECDSA-P256 sig by hostIdPub over canonical fields>"
  }
  ```
- **Privacy & anti-tracking properties:**
  - `bleToken` rotates every session (advertised in BLE Service Data alongside the Live Sync Service UUID) — no static Bluetooth MAC or user name is broadcast in cleartext BLE advertisements!
  - `exp` enforces a strict **2–5 minute join window** (configurable; default 3 minutes). A photographed QR is useless after expiry or once the Host taps *"Lock room"*.

### 4.3 Layer 3 — Ephemeral Key Exchange + Explicit Mutual Authorization
1. Peer scans the Host's Digital QR, verifies `sig` against `hostIdPub` and checks `now <= exp` (plus checks if `hostIdPub` matches a previously scanned Printed Sync Card → shows **"Sync Card Verified ✓"** or **"New / Unverified Host"**).
2. Peer connects over BLE to the peripheral advertising `bleToken`, generates an ephemeral P-256 keypair (`peerEphPub`), and sends `HELLO`:
   - `{ sid, peerIdPub, peerEphPub, peerNonce, displayName, sig(peerIdPub, "HELLO" || sid || hostEphPub || peerEphPub || hostNonce || peerNonce) }`.
3. Both sides compute `sharedSecret = ECDH-P256(hostEph, peerEph)` and derive via **HKDF-SHA256** (salt = `sid || hostNonce || peerNonce`, info = `"flexcapades-ble-v1"`):
   - `K_h2p` (256-bit AES-GCM key, Host → Peer)
   - `K_p2h` (256-bit AES-GCM key, Peer → Host)
   - `SAS` = 6-digit Short Authentication String (`HKDF(..., "sas")` bound to `hostIdPub || peerIdPub || hostEphPub || peerEphPub || sid`).
4. **Mandatory Explicit Mutual Consent Gate (Zero Bytes Before Both Approve):**
   - **Host UI:** *"Join request from **Alice** (`Sync Card K7M2-9QXP ✓` / `Unverified guest`) — Match code: **482-917** — [Approve] [Deny]"*
   - **Peer UI:** *"Join **Bob's** live circle (`Common Ground · Veil active: 42 shared, 11 excluded`) — Match code: **482-917** — [Confirm & Join] [Cancel]"*
   - Only after **both** devices exchange signed/MAC'd `AUTH_OK` frames over the encrypted channel does any profile or Careful Confer payload leave either device.
   - *(Note: If both parties previously scanned each other's Printed Sync Cards, the UI highlights `Identity verified via Sync Card ✓` — reducing MITM risk even further — while STILL requiring explicit per-session tap approval so a stolen card can never silently join.)*

### 4.4 Layer 4 — Replay Protection, Termination & Revocation
- **Replay protection:**
  - Every encrypted frame uses a deterministic 96-bit AES-256-GCM nonce: `epoch(32) || direction(8) || seq(56)`.
  - Each receiver tracks `highestSeq` per `(peerId, epoch)` and **strictly rejects any packet with `seq <= highestSeq`** (plus rejects any `sid` not matching the active session or already in the closed-session blocklist).
- **Explicit termination & peer removal:**
  - **Peer leaves:** Peer sends encrypted `LEAVE(sid, epoch)`, disconnects GATT, and zeroes all ephemeral keys and in-memory session copies of other peers' profiles (unless explicitly saved by user policy).
  - **Host removes a peer:** Host drops that peer's GATT link, increments `epoch` (`epoch + 1`), and runs a pairwise `REKEY(epoch+1)` (fresh ephemeral DH or fresh pairwise keys) with all remaining peers so the removed peer cannot decrypt or inject any subsequent updates.
  - **Host ends session:** Host broadcasts `CLOSE_SESSION`, closes GATT server/advertiser, and zeroes all ephemeral keys. **Zero background auto-reconnect** is permitted once a session ends.

---

## 5. Veil at Egress & Operation-Aware Careful Confer

### 5.1 Hard Veil Egress Invariant (Every Sync & Every Delta)
1. **Single egress gate:** Every initial `FULL_SYNC` and every live `DELTA` packet MUST pass through the **Package B Phase 1 Veil egress filter** on the sender's device before serialization. Veiled topics, veiled ratings, and unshared personal notes (`shared !== true`) **never leave the device**.
2. **Silent local edits on Veiled topics:** If a participant edits a rating that is currently excluded by their Veil, the app emits **zero BLE packets** — not even a metadata ping or count change — preventing timing side-channels.
3. **Sender-only compact disclosure summary:** Before tapping Confirm & Join, the sender sees their own approved compact disclosure line (e.g., `Sharing 42 rated topics · 11 excluded by Veil · Details ▾`). **Never transmit the "11 excluded by Veil" count to Host or Peers** — otherwise peers learn how many hidden topics exist.
4. **Mid-session Veil tightening (`WITHDRAW_TOPIC`):** If a user raises their Veil during a live session to exclude a topic that was already synced earlier, send `WITHDRAW_TOPIC(topicId)` so honest peers remove it from live display, while showing a clear UI notice: *"Removed from live view — people who already saw it cannot have it erased."*

### 5.2 Operation-Aware Careful Confer (Reciprocal Conditional Disclosure)

How can two phones (or a 6-phone circle) run operation-aware reciprocal disclosure (`Shared / Common Ground`, `Complementary / Communion`, `Divergent / Circle Minus`, `Full Arc`) over BLE without exposing raw non-matching ratings? Two honest architectural models apply, with sharp tradeoffs:

#### Model A — 2-Phone Cryptographic ECDH-PSI (Zero Trusted Intermediary; Discrete Match Buckets)
- **How it works:** Both phones agree on a discrete match-predicate encoding for the chosen operation:
  - *Sexcapades Shared:* `(topicId, "SHARED_POS")` for every Veil-cleared topic with `give >= 36 || receive >= 36` (excluding hard limits).
  - *Sexcapades Complementary (Bow-tie):* Phone A encodes `(topicId, "A_GIVES_B_REC")` for `give >= 36` and `(topicId, "A_REC_B_GIVES")` for `receive >= 36`; Phone B encodes the dual tags — intersection reveals **only complementary pairs**!
  - *Stance-Skin Discrete Operations:* Quantize Veil-cleared pole stances into coarse buckets (e.g., `ADV_STRONG`, `ADV_MOD`, `OPPOSED_PAIR`) so exact intersection reveals shared strong stances (`Common Ground`), opposing strong stances with high receptivity (`Communion`), or sharp divergence (`Circle Minus`).
- **Protocol over the authenticated BLE channel:**
  1. Alice picks fresh secret scalar $r_A$ (P-256 or Ristretto255), hashes each eligible tag to a curve point $P_i = H(\text{tag}_i)$, sends shuffled $\{P_i^{r_A}\}$ to Bob.
  2. Bob picks $r_B$, sends back shuffled $\{P_i^{r_A r_B}\}$ (paired with blinded indices) AND shuffled $\{Q_j^{r_B}\}$.
  3. Alice raises Bob's set to $r_A$ to get $\{Q_j^{r_A r_B}\}$ and computes the exact intersection locally; she learns **only matching tags** and zero information about Bob's non-matching topics!
  4. Both sides then exchange plaintext details (exact numbers, shared notes) **only for the intersecting `topicId`s**.
- **Performance over BLE:** 300 topics × 33B compressed points ≈ 10 KB per direction (~20–35 KB total exchange) = **~2–4 seconds over BLE 5.0 (MTU 247B)**! (Note: standard WebCrypto P-256 does not expose raw hash-to-curve + arbitrary scalar multiplication, so ECDH-PSI requires a tiny audited pure-JS/WASM Ristretto255/Curve25519 library ~15 KB, e.g. `@noble/curves`, or native crypto in the shell.)
- **Honest limitations:**
  - **Discrete buckets only** — cannot compute exact continuous `Circle Minus` signed distance or continuous `Full Arc` rankings without either coarse quantization or revealing the topic.
  - **Circle scaling:** Pairwise ECDH-PSI across 6 phones is $\binom{6}{2} = 15$ pairs (still feasible in ~10–15 seconds if the Host relays opaque blinded blobs between pairs, revealing only pairwise intersections — or group-wide intersection via sequential blinding, though sequential blinding still lets an intermediate peer see pairwise subsets unless padded).

#### Model B — Hosted-Circle Ephemeral-RAM Evaluation (Honest-But-Curious Host; Full Continuous Operations)
- **How it works:** For 3–6 phone hosted circles needing full continuous math (`Communion`, `Common Ground`, `Circle Minus`, `Full Arc`, live projection curves), each peer sends its **Veil-cleared** payload over pairwise encrypted BLE to the Host. The Host computes the exact FlexCapades comparison engine in ephemeral RAM and pushes only the operation-scoped result back to each peer.
- **Honest trust boundary:** The **Host device holds all participants' Veil-cleared ratings in memory** for the duration of the session. Non-host peers only receive the operation-scoped view. **Mandatory UX rule:** Every peer's join confirmation screen MUST state plainly: *"[Host Name]'s device computes this circle's comparison from your Veil-cleared topics; topics behind your Veil are never sent."*

### 5.3 Inference Risks & Irrevocability (Explicit Threat Analysis)

| Risk | What Host or Peer Can Infer | Mandatory Mitigation |
|---|---|---|
| **Differential Probing (Live Editing Attack)** | In a live Careful Confer session, Alice edits her rating on Topic X from `0` to `+80` and watches whether Topic X suddenly pops into the shared match — systematically probing Bob's hidden topics one by one! | **Committed-Snapshot Rounds (Mandatory for Careful Confer):** Freeze each participant's Careful Confer input snapshot at round start. Live edits stay local drafts until **all participants explicitly tap "Run Next Round"** (with a visible round counter & rate limit, e.g. max 1 round / 2 min, and a diff notice of how many topics changed). |
| **Non-Match / Absence Inference** | If Alice rated Topic X `+80` and it doesn't appear in Shared, Alice knows at least one peer didn't match — though she cannot distinguish whether Bob rated low, didn't rate it, or Veiled it. | **Preserve plausible deniability:** NEVER transmit "Veiled" flags, "topic excluded by Veil" counts, or "unrated vs. Veiled" distinctions on the wire. Only non-Veiled eligible sets enter PSI or Host RAM. |
| **Traffic & Timing Side-Channels** | Observing a burst of 80-byte BLE packets right after someone taps their screen reveals *when* and roughly *how many* topics changed. | Pad encrypted delta frames to fixed buckets (e.g. 128B / 512B), coalesce rapid edits into a 2–3s batch window, and emit **zero** packets for Veiled edits. |
| **Irrevocability of Previously Disclosed Data** | Once a rating, match result, or comparison view reaches another phone's RAM/screen (or a human reads it), **it cannot be cryptographically revoked or un-seen**. | Never promise "undo sharing" or "retract from their device." State plainly in UI before join and on `WITHDRAW_TOPIC`: *"Raising your Veil stops future updates and hides this topic from live screens, but cannot erase what was already shared or seen."* |

---

## 6. Phased Prototype & Test Plan (Two-Phone PoC → Six-Phone Hosted Circle)

No production code or architectural migration starts until owner rulings (§7.3). Once approved, execute in three gated stages:

### Stage 0 — Bench & Multi-Device Host Verification (Zero New App Architecture)
- **Goal:** Verify the real host BLE ceiling before building a phone wrapper.
- **Work:** Build an isolated bench branch refactoring `02-watch-link.js`'s `ble` singleton to `Map<deviceId, BleLink>` + test against 2–6 emulated BLE peripherals (`nRF Connect` / Linux `bless` / Android BLE peripheral test app) on the owner's actual target host device(s).
- **Metrics recorded:** Max simultaneous stable GATT links on actual hardware, ATT MTU negotiated, throughput for 2 KB chunked payload, reconnect latency after deliberate out-of-range walk.

### Stage 1 — Two-Phone Proof of Concept (Android-First)
- **Goal:** Prove end-to-end authenticated, Veil-stripped, offline phone-to-phone BLE Live Sync on real phones.
- **Minimal build scope (prototype branch / separate companion harness — NOT merged into production web shell yet):**
  - Thin native Android BLE Peripheral/Central companion shell (Kotlin or Capacitor plugin) exposing the dedicated 128-bit Live Sync GATT Service (`CTRL_RX/TX`, `DATA_RX/TX`, `FOREGROUND_SERVICE_TYPE_CONNECTED_DEVICE`) + local WebView bridge to FlexCapades.
  - Wire up: Printed Sync Card `idPub` prototype, Digital Expiring QR (`FCLIVE1`), ECDH-P256 + HKDF + AES-256-GCM + 6-digit SAS mutual approval dialog, binary chunked `SCP3` transfer, live delta sync with `rev` counters, `LEAVE`/`CLOSE_SESSION` teardown, and **static QR fallback verification**.
- **Two mandatory sub-tests:**
  1. **Native Android Host ↔ Native Android Peer** (full dual-role capability).
  2. **Native Android Host ↔ Stock Chrome on Android Peer (Web Bluetooth)** (proves zero-install Android peer joining!).
- **Acceptance criteria (Stage 1 stop-lines):**
  - **0 Veil canary leaks:** Hidden/Veiled test topic never appears in any captured BLE packet (verified via Android HCI snoop log + Wireshark + host RAM dump).
  - **0 unauthenticated bytes:** Zero profile bytes transmitted before *both* devices tap Approve on the matching 6-digit SAS.
  - **Replay & expiry rejected:** Replaying a captured `seq` frame fails AEAD/seq check; scanning an expired QR (`exp` passed) or closed `sid` is rejected loudly.
  - **Transfer latency:** 2 KB Veil-filtered profile syncs in `< 1.0 s`; live single-topic delta syncs in `< 300 ms`.
  - **Static QR fallback intact:** Turning Bluetooth off falls back cleanly to scanning the Sync Card static QR with zero data loss.

### Stage 2 — Six-Phone Hosted-Circle Test
- **Goal:** Stress-test real-room 6-phone circle dynamics, background/screen-lock behavior, revision convergence, and Careful Confer.
- **Test rig:** 1 Android Host phone (foreground service + screen-awake guidance) + 5 peer phones (mix of Android native, Android Chrome Web Bluetooth, and — if iOS native shell is approved — 1–2 iOS native `CoreBluetooth` test phones).
- **Test matrix (45-minute scripted rehearsal):**
  1. **Staggered & simultaneous join:** All 5 peers scan Host's expiring QR within 2 minutes, verify SAS, approve; measure join time & GATT stability.
  2. **Live rating bursts:** All 5 peers submit 10 live rating edits concurrently; verify `rev` convergence across all 6 screens with **0 lost updates** and **0 duplicate records**.
  3. **Background / screen-lock & out-of-range recovery:** Lock 2 peer screens for 5 minutes and walk 1 peer out of BLE range (15 m) while editing offline; return and verify automatic `HELLO_RESUME` delta catch-up (and `FULL_SYNC` fallback on >32-delta gap).
  4. **Peer removal & epoch rekeying:** Host removes Peer #5; verify Peer #5's subsequent frames are rejected and Peer #5 cannot decrypt post-removal `epoch+1` deltas (verified via packet capture).
  5. **Careful Confer round-freeze & ECDH-PSI timing:** Run 2-phone ECDH-PSI (verify `< 5 s` and zero non-match leakage) + 6-phone Committed-Snapshot Careful Confer (verify live edits stay local until unanimous "Next Round" tap).
  6. **Chipset ceiling stress test:** If Host hardware drops links at 5 simultaneous connections, test the §2.2 **Slot-Queued Reconnect** fallback and confirm all 6 phones stay synchronized within `< 5 s` convergence.
- **Standing failure conditions (stop-the-line):**
  - Any Veil canary byte on the wire;
  - Any silent update loss or permanent `rev` divergence after reconnect;
  - Any unconfirmed/unapproved join or accepted replay packet;
  - Unrecoverable link storm (> 2 unrecovered drops/hour/peer without auto-resume).

---

## 7. Dependencies, Scope, Capacity Coordination & Owner Decisions Needed

### 7.1 Hard Dependencies & Sequencing Against Existing Work

| Priority | Workstream | Owner(s) | Dependency Relationship to BLE Live Sync |
|---|---|---|---|
| **1 (Hard Prerequisite)** | **Package B Phase 1 — Veil Egress Strip + Compact Disclosure Summary** (`PACKAGE-B-PARTIAL-RULINGS`, `COMPACT-DISCLOSURE-APPROVED`) | Gemineigh (YoBiche privacy review) | **MUST land first.** Fixes Sync Card Pages & `sxRatedNodeSet` leak and creates the single canonical Veil egress-strip function that BLE Live Sync, static Sync Cards, and Sentinel Mediator all call. |
| **2 (Parallel / Aligning)** | **Reveal / Blind Operation-Aware Investigation** (`CONDITIONAL-DISCLOSURE-INVESTIGATION`, `ADAPTATION-AND-BLIND-FOLLOWUP`) | Gemineigh + YoBiche | Aligns operation-aware Reveal / Careful Confer semantics and naming across static offline shares and live BLE circles before writing Careful Confer protocol code. |
| **3 (Parallel — Independent)** | **Sentinel Mediator Phase 0** (zero-backend prompt export + Sentinel delimited re-import) | Gemineigh + Chatterine | Independent of BLE (YoBiche confirmed Phase 0 can ship right after Veil strip without waiting on BLE); BLE only gates Sentinel Mediator Phase 2 (multi-device room). |
| **4 (Independent Bench)** | **BLE Stage 0 Bench + GibberWear Track Alignment** (`WAITING-ON-JASON.md`) | Gemineigh | Can run right after Veil strip; refactoring `02-watch-link.js` to multi-device serves both GibberWear and BLE Live Sync. |
| **5 (New Architecture Gate)** | **BLE Live Sync Stage 1 (Two-Phone PoC) → Stage 2 (Six-Phone Circle)** | Gemineigh (+ YoBiche security/privacy review) | **Blocked on owner ruling §7.3 #1 (Native shell architecture)** — cannot run a phone BLE Peripheral or iOS BLE inside a pure browser app. |

### 7.2 Capacity Note
All four active Gemineigh items (Package B Phase 1 Veil strip, Reveal/Blind investigation, BLE Live Sync prototype, and Sentinel Mediator Phase 0) share one implementation lane. Executing **Package B Phase 1 Veil egress strip first** unblocks *all three* downstream tracks cleanly with zero throwaway code.

### 7.3 Owner Decisions Needed (No Prototype Build Starts Until Ruled)

1. **Native wrapper strategy (Critical Architectural Gate):** Because browsers cannot act as BLE Peripherals and iOS Safari has no Web Bluetooth, which path should prototype work target?
   - **Option A (Recommended for fastest PoC):** **Capacitor thin native shell** (wraps the existing FlexCapades web app with a small custom Kotlin + Swift BLE plugin; keeps 100% of app logic in existing JS/HTML/CSS, unlocks Android Peripheral + iOS CoreBluetooth, and still lets stock Android Chrome peers join an Android Host over Web Bluetooth).
   - **Option B:** **Android-only minimal Kotlin BLE companion bridge first** (validates 2-phone & 6-phone Android BLE fastest; defers iOS BLE until Android circle mechanics are proven, keeping static QR fallback for iOS).
   - **Option C:** **Defer BLE phone-to-phone sync** if maintaining a native mobile shell (Play Store / TestFlight / sideload APK) is outside current project appetite; keep static QR + future optional internet/LAN relay instead.
2. **Careful Confer trust model for 2-phone vs. 6-phone circles:**
   - **Option A (Recommended):** Use true zero-intermediary **ECDH-PSI** for 2-phone discrete Careful Confer, and **Honest-But-Curious Ephemeral-RAM Host + Committed-Snapshot Rounds** (with explicit Host-visibility disclosure) for 3–6 phone continuous circles.
   - **Option B:** Use Ephemeral-RAM Host + Committed-Snapshot Rounds uniformly for both 2-phone and 6-phone (simpler protocol, zero extra crypto library, but requires trusting the Host phone with Veil-cleared ratings).
3. **Printed Sync Card persistent public identity (`idPub` + `idFp`):**
   - Approve adding an optional P-256 public identity key (`idPub`) and short human fingerprint (`idFp`) to future Sync Card exports (purely additive, backward-compatible with existing Sync Cards, never granting session access without an expiring QR + explicit SAS confirmation)?
4. **iOS participation target for Stage 2 (six-phone test):**
   - Include iOS native (`CoreBluetooth`) in Stage 2 (requires an Apple Developer account / TestFlight provisioning), OR run Stage 1 & Stage 2 Android-first (with iOS peers verified on the static QR fallback)?
5. **Confirm next immediate execution order:**
   - Start **Package B Phase 1 Veil egress strip** next (hard prerequisite for BLE Live Sync, Sentinel Mediator, and Sync Card leak fix), OR complete the **Reveal / Blind operation-aware research report** first?

---

## 8. Coordination & Verification Notes

- **YoBiche (Privacy & Blind/Reveal review):** Flagged for review of §4 (handshake auth, replay, epoch rekeying) and §5 (Veil egress invariant, ECDH-PSI vs. Host-RAM Careful Confer, differential probing round-freeze, irrevocability disclosure).
- **Chatterine (Commissioning lane & UX copy):** Reply filed in `INBOX/Chatterine.md` summarizing findings, platform limits, test plan, and the five owner decisions needed.
- **Verification note:** All codebase claims in §1 were verified directly against `main` (`9e40164c`) in `app/js/scene-sentinel/02-watch-link.js`, `app/js/modules/05c-share-qr.js`, `06c0-sync-card.js`, `06c-converter-pipeline.js`, `05b1a-sync-metrics.js`, `app/js/skin-loader/05-roster-freemium.js`, `GIBBERLINK_SPECIFICATION.md`, and `docs/indaba-ble-message-model-2026-11-29.md`. Hardware GATT concurrent-link ceilings and real-room reconnect metrics are platform-estimated and explicitly assigned to Stage 0 / Stage 2 benching rather than asserted as measured facts.

— *Gemineigh (Gemini), 2026-12-04*
