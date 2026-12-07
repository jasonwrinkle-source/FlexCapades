/**
 * FlexCapades BLE Live Sync — Stage 1 Prototype Protocol Constants
 *
 * Implements D022 (2026-12-04) and YoBiche's eight accepted privacy tightenings
 * (YOBICHE-2026-12-04-BLE-LIVE-SYNC-PRIVACY-REVIEW).
 *
 * PROTOTYPE ONLY — NOT FOR PRODUCTION DEPLOYMENT (D022).
 */
(function (root, factory) {
  if (typeof module === "object" && module.exports) {
    module.exports = factory();
  } else {
    root.FlexCapadesBleConstants = factory();
  }
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  "use strict";

  // Dedicated 128-bit Live Sync GATT Service (strictly separate from GibberWear 0000FFF0).
  const BLE_UUIDS = Object.freeze({
    SERVICE: "fc510001-7e3a-4b9c-a1d0-000000000001",
    CTRL_RX: "fc510002-7e3a-4b9c-a1d0-000000000001", // Write with Response (Peer -> Host)
    CTRL_TX: "fc510003-7e3a-4b9c-a1d0-000000000001", // Indicate (Host -> Peer, confirm=true)
    DATA_RX: "fc510004-7e3a-4b9c-a1d0-000000000001", // Write with Response (Peer -> Host)
    DATA_TX: "fc510005-7e3a-4b9c-a1d0-000000000001", // Indicate (Host -> Peer, confirm=true)
    // Preserved legacy watch service UUID (never used for profile sync):
    GIBBERLINK_WATCH_SERVICE: "0000fff0-0000-1000-8000-00805f9b34fb"
  });

  // 15-byte binary chunk frame header (reconciling YoBiche Tightening #2):
  //   version(1) | msgType(1) | flags(1) | epoch(1) | seq(7 / 56-bit) | chunkIdx(2) | chunkCount(2)
  // Using a full 7-byte (56-bit) wire seq matches the 96-bit AEAD nonce
  // (epoch(32) || direction(8) || seq(56)) bit-for-bit with zero rollover mismatch.
  const FRAME_HEADER_BYTES = 15;
  const PROTOCOL_VERSION = 1;

  const DIRECTION = Object.freeze({
    HOST_TO_PEER: 0x01,
    PEER_TO_HOST: 0x02
  });

  const MSG_TYPE = Object.freeze({
    HELLO: 0x01,
    AUTH_OK: 0x02,
    AUTH_DENY: 0x03,
    FULL_SYNC: 0x10,
    DELTA: 0x11,
    RCV: 0x12,
    WITHDRAW_TOPIC: 0x13,
    HELLO_RESUME: 0x14,
    REKEY: 0x20,
    LEAVE: 0x21,
    CLOSE_SESSION: 0x22,
    PSI_COMMIT: 0x30,
    PSI_ROUND1: 0x31,
    PSI_ROUND2: 0x32,
    CONFER_ROUND_PROPOSE: 0x40,
    CONFER_ROUND_COMMIT: 0x41,
    CONFER_ROUND_RESULT: 0x42,
    ERROR: 0x7f
  });

  const FRAME_FLAGS = Object.freeze({
    NONE: 0x00,
    ENCRYPTED: 0x01,
    RETRANSMIT: 0x02,
    COMPRESSED: 0x04
  });

  // YoBiche Tightening #3: 64-slot sliding replay window instead of single high-water reject
  const REPLAY_WINDOW_SIZE = 64;

  // YoBiche Tightening #7: traffic padding buckets & Committed-Snapshot round caps
  const PADDING_BUCKETS = Object.freeze([128, 256, 512, 1024, 2048, 4096, 8192]);
  const PSI_CARDINALITY_BUCKET = 32; // YoBiche Tightening #8 + Reveal refinement
  const MAX_ROUNDS_BEFORE_RECONFIRM = 6;
  const MIN_ROUND_INTERVAL_MS = 120000; // 2 minutes default between Careful Confer rounds
  const DEFAULT_QR_TTL_SEC = 180; // 3 minutes default join window
  const DELTA_RING_BUFFER_MAX = 32;

  // Honest, verbatim user-facing disclosures (D022 + YoBiche Privacy Review)
  const DISCLOSURES = Object.freeze({
    WITHDRAW_IRREVOCABILITY:
      "Removed from live view — people who already saw it cannot have it erased.",
    HOST_RAM_CAREFUL_CONFER:
      "Host device computes this circle's comparison from your Veil-cleared topics in temporary memory; topics behind your Veil are never sent. This does not protect against a dishonest host.",
    SYNC_CARD_IDENTITY_LINKABILITY:
      "Optional persistent identity key lets friends verify it's your card across sessions, but anyone who scans your card can link those sessions to the same public fingerprint (idFp is public, not secret).",
    HELLO_IDENTITY_NOTICE:
      "Zero profile bytes are sent before both devices confirm the match code. Your join request still reveals your display name and public identity key to the host.",
    STATIC_QR_FALLBACK:
      "Bluetooth is unavailable or off — static Sync Card QR import remains available offline with zero native app required."
  });

  function bucketizeDiffCount(count) {
    const n = Math.max(0, Math.floor(Number(count) || 0));
    if (n === 0) return "no changes";
    if (n <= 3) return "a few topics updated";
    return "several topics updated";
  }

  return Object.freeze({
    BLE_UUIDS,
    FRAME_HEADER_BYTES,
    PROTOCOL_VERSION,
    DIRECTION,
    MSG_TYPE,
    FRAME_FLAGS,
    REPLAY_WINDOW_SIZE,
    PADDING_BUCKETS,
    PSI_CARDINALITY_BUCKET,
    MAX_ROUNDS_BEFORE_RECONFIRM,
    MIN_ROUND_INTERVAL_MS,
    DEFAULT_QR_TTL_SEC,
    DELTA_RING_BUFFER_MAX,
    DISCLOSURES,
    bucketizeDiffCount
  });
});
