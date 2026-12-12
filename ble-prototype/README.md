# FlexCapades BLE Live Sync — Stage 1 Prototype (D022)

> **PROTOTYPE ONLY — NOT FOR PRODUCTION DEPLOYMENT (D022).**
> Zero modifications have been made to production `app/` or `site-tree/` bundles.
> This isolated directory implements the Stage 1 Android-first BLE Live Sync prototype for independent technical review (`Chatterine-Work`), privacy review (`YoBiche`), and two-phone Android smoke testing.

## Architecture

- **`ble-prototype/src/protocol-constants.js`** — Dedicated 128-bit GATT Service (`fc510001-7e3a-4b9c-a1d0-000000000001`, strictly separate from GibberWear `0000FFF0`), 15-byte binary frame header with full 56-bit wire `seq`, 64-slot replay window, traffic padding buckets, `PSI_CARDINALITY_BUCKET = 32`, and verbatim user-facing threat-model disclosures.
- **`ble-prototype/src/crypto-handshake.js`** — Zero-dependency WebCrypto P-256 ECDSA identity keys, expiring signed `FCLIVE1:` QR invites binding `op` into the signature, signed `HELLO`, ECDH-P256 + HKDF-SHA256 directional session keys (`K_h2p` / `K_p2h`) and 6-digit SAS bound to `sid|op|idPubs|ephPubs`, deterministic 96-bit AEAD nonces (`epoch(32) || dir(8) || seq(56)`), traffic bucket padding, binary chunking/reassembly, and 64-slot sliding replay window.
- **`ble-prototype/src/ecdh-psi.js`** — Pure-JS zero-dependency NIST P-256 ECDH-PSI for 2-party Careful Confer (`I2R` / `R2I` directional namespaces, Sexcapades `cross`/`straight`, stance `straight`/`cross`/opt-in `minus` gated on mutual finite positive receptivity with hard limits blocked), 32-bucket random dummy cardinality padding, and pre-exchange exact-token-set commitment verification (`commitBlindedSet` / `verifyBlindedSetCommitment`).
- **`ble-prototype/src/session-engine.js`** — Multi-peer `BleLiveSyncHost` (`Map<peerId, PeerLink>`) and `BleLiveSyncPeer`: fail-closed Veil egress strip (plugs directly into canonical `sxVeilFilterAllowedIds`), zero BLE packets on Veiled edits, sender-only Veil exclusion count, mutual SAS `AUTH_OK` gate (zero profile bytes before approval), per-peer delivery tracking for scoped `WITHDRAW_TOPIC`, peer removal with `REKEY(epoch+1)` + `bleToken` rotation + closed-`sid` blocklist, 3–6 phone Careful Confer Committed-Snapshot Rounds with unanimous approval + rate limit + bucketed diff notice, and clear live-copy vs saved-copy leave semantics.
- **`ble-prototype/src/web-ble-client.js`** — Stock Android Chrome Web Bluetooth Central adapter (`WebBleLiveSyncClient`) with clean offline fallback (`static-qr-fallback`) when `navigator.bluetooth` is unavailable (e.g., iOS Safari).
- **`ble-prototype/android-shell/`** — Thin Android-first Capacitor v6 native shell:
  - `AndroidManifest.xml` (`BLUETOOTH_SCAN` with `neverForLocation`, `BLUETOOTH_CONNECT`, `BLUETOOTH_ADVERTISE`, `FOREGROUND_SERVICE_CONNECTED_DEVICE`).
  - `BleLiveSyncForegroundService.kt` (Android 14+ `FOREGROUND_SERVICE_TYPE_CONNECTED_DEVICE` notification lifecycle; holds zero profile data).
  - `BleLiveSyncPlugin.kt` (GATT Peripheral server using `PROPERTY_INDICATE` with `confirm = true`, rotating 8-byte `bleToken` Service Data with zero device-name/static-identifier leakage, MTU 517 negotiation, multi-peer `ConcurrentHashMap`, dual-role Central scanning, and Android Keystore hardware-backed P-256 identity key creation/signing/deletion).

## Traceability — YoBiche's Eight Accepted Tightenings (`YOBICHE-2026-12-04-BLE-LIVE-SYNC-PRIVACY-REVIEW`)

| # | Tightening | Prototype Implementation |
|---|---|---|
| 1 | `op` signed inside QR & SAS; `HELLO` identity disclosure | `crypto-handshake.js` (`canonicalQrMessage`, `deriveSessionKeys`), `DISCLOSURES.HELLO_IDENTITY_NOTICE` |
| 2 | Exact 15-byte binary header with 7-byte (56-bit) wire `seq` matching 96-bit AEAD nonce | `protocol-constants.js` (`FRAME_HEADER_BYTES = 15`), `crypto-handshake.js` (`chunkFrame`, `buildNonce96`) |
| 3 | 64-slot sliding replay window; retransmits use fresh `seq` | `crypto-handshake.js` (`ReplayWindow`, `REPLAY_WINDOW_SIZE = 64`) |
| 4 | Scoped `WITHDRAW_TOPIC` (only to peers who received topic) + verbatim irrevocability copy | `session-engine.js` (`deliveredTopicsByPeer`, `onVeilChanged`), `DISCLOSURES.WITHDRAW_IRREVOCABILITY` |
| 5 | Peer removal increments `epoch`, rotates `bleToken`, closes old `sid` | `session-engine.js` (`removePeerAndRekey`, `closedSids`), `BleLiveSyncPlugin.kt` (`rotateAdvertisedToken`) |
| 6 | Honest WebCrypto teardown vs native Keystore erasure; live vs saved copy distinction; opt-in Sync Card linkability disclosure | `session-engine.js` (`teardownNote`, `liveSessionCopies` vs `savedDeviceCopies`, `createOptInSyncCardIdentityRecord`), `BleLiveSyncPlugin.kt` (`deleteIdentityKey`) |
| 7 | 3–6 phone Careful Confer: Host-RAM disclosure, Committed-Snapshot Rounds, unanimous approval, bucketed diff notice, round cap, traffic padding buckets | `session-engine.js` (`runCommittedConferRound`), `protocol-constants.js` (`PADDING_BUCKETS`, `bucketizeDiffCount`, `DISCLOSURES.HOST_RAM_CAREFUL_CONFER`) |
| 8 | 2-party ECDH-PSI 32-bucket cardinality padding + pre-exchange exact-token-set commitment + normative `I2R`/`R2I` namespaces | `ecdh-psi.js` (`buildDirectionalTokens`, `padBlindedSet`, `commitBlindedSet`, `verifyBlindedSetCommitment`) |

## Honest Threat Model

- **Protected against:** Passive BLE eavesdroppers, rogue in-room GATT scanners/MITMs (via expiring signed QR + ECDH-P256 + 6-digit SAS), replayed frames, photographed expired QR invites, kicked peers rejoining or reading post-removal updates, and accidental transmission of Veiled topics or Veil exclusion counts.
- **NOT protected against (disclosed verbatim in UI):**
  - Screenshots, photos, or memory by an already-authorized peer once they have seen a topic (`WITHDRAW_TOPIC` removes from live view only).
  - A dishonest Host device in 3–6 phone Host-RAM Careful Confer (topics behind your Veil are never sent, but Veil-cleared topics are computed in temporary Host RAM).
  - Cross-session linkability if a user opts into embedding a persistent public identity key (`idPub`/`idFp`) on their Sync Card.
  - Web-layer RAM zeroization limits (WebCrypto drops references; genuine hardware key erasure requires the native Android Keystore / iOS Secure Enclave layer).

## Running Automated Verification

```bash
node tests/ble-stage1.test.cjs
```

`tests/ble-stage1.test.cjs` extracts the live canonical `sxVeilFilterAllowedIds` directly from `app/js/modules/02o-ratings-scales.js` and verifies all 5 mandatory Stage 1 acceptance tests plus replay window, MTU chunking, peer removal/rekeying, real P-256 2-party ECDH-PSI, 3–6 phone Careful Confer rounds, leave/fallback semantics, and Android Kotlin/Manifest parity.
