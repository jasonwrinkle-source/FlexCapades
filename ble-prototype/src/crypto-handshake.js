/**
 * FlexCapades BLE Live Sync — WebCrypto Handshake, AEAD Framing & Replay Window
 *
 * Works natively in Node >= 20 (globalThis.crypto.subtle), Chrome on Android
 * (Web Bluetooth), and Capacitor WebViews with zero external dependencies.
 *
 * Enforces D022 & YoBiche's accepted privacy tightenings:
 *  - FCLIVE1 expiring QR signs canonical fields INCLUDING `op` (Tightening #8)
 *  - Persistent P-256 identity key + short fingerprint (`idFp`), opt-in only
 *  - Ephemeral ECDH-P256 + HKDF-SHA256 directional AES-256-GCM keys + 6-digit SAS
 *  - 7-byte (56-bit) wire `seq` matching 96-bit AEAD nonce (Tightening #2)
 *  - 64-slot sliding replay window bitmap (Tightening #3)
 *  - Traffic bucket padding to hide exact delta sizes (Tightening #7)
 *
 * PROTOTYPE ONLY — NOT FOR PRODUCTION DEPLOYMENT (D022).
 */
(function (root, factory) {
  if (typeof module === "object" && module.exports) {
    module.exports = factory(require("./protocol-constants.js"));
  } else {
    root.FlexCapadesBleCrypto = factory(root.FlexCapadesBleConstants);
  }
})(typeof globalThis !== "undefined" ? globalThis : this, function (C) {
  "use strict";

  const subtle = globalThis.crypto && globalThis.crypto.subtle;
  const getRandomValues =
    globalThis.crypto && globalThis.crypto.getRandomValues
      ? (arr) => globalThis.crypto.getRandomValues(arr)
      : null;

  if (!subtle || !getRandomValues) {
    throw new Error("WebCrypto (crypto.subtle + getRandomValues) is required.");
  }

  const te = new TextEncoder();
  const td = new TextDecoder();

  function b64uEncode(bytes) {
    const u8 = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes);
    if (typeof Buffer !== "undefined") {
      return Buffer.from(u8).toString("base64url");
    }
    let bin = "";
    for (let i = 0; i < u8.length; i++) bin += String.fromCharCode(u8[i]);
    return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
  }

  function b64uDecode(str) {
    const clean = String(str || "").trim();
    if (typeof Buffer !== "undefined") {
      return new Uint8Array(Buffer.from(clean, "base64url"));
    }
    const pad = clean.length % 4 === 0 ? "" : "=".repeat(4 - (clean.length % 4));
    const bin = atob(clean.replace(/-/g, "+").replace(/_/g, "/") + pad);
    const out = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
    return out;
  }

  function concatBytes(...parts) {
    let total = 0;
    for (const p of parts) total += p.length;
    const out = new Uint8Array(total);
    let offset = 0;
    for (const p of parts) {
      out.set(p, offset);
      offset += p.length;
    }
    return out;
  }

  function randomBytes(n) {
    const out = new Uint8Array(n);
    getRandomValues(out);
    return out;
  }

  function randomSessionId() {
    const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
    const rnd = randomBytes(8);
    let s = "";
    for (let i = 0; i < 8; i++) s += alphabet[rnd[i] % alphabet.length];
    return s;
  }

  // Compress 65-byte uncompressed P-256 point (0x04 || X(32) || Y(32)) -> 33 bytes
  function compressP256Point(uncompressed) {
    if (!(uncompressed instanceof Uint8Array) || uncompressed.length !== 65 || uncompressed[0] !== 0x04) {
      throw new Error("Expected 65-byte uncompressed P-256 public key");
    }
    const out = new Uint8Array(33);
    out[0] = (uncompressed[64] & 1) === 1 ? 0x03 : 0x02;
    out.set(uncompressed.subarray(1, 33), 1);
    return out;
  }

  async function sha256(bytes) {
    const buf = await subtle.digest("SHA-256", bytes instanceof Uint8Array ? bytes : te.encode(String(bytes)));
    return new Uint8Array(buf);
  }

  async function formatIdentityFingerprint(idPubRaw65Or33) {
    const digest = await sha256(idPubRaw65Or33);
    const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
    let chars = "";
    for (let i = 0; i < 8; i++) {
      chars += alphabet[digest[i] % alphabet.length];
    }
    return chars.slice(0, 4) + "-" + chars.slice(4, 8);
  }

  async function generateIdentityKeypair() {
    const kp = await subtle.generateKey(
      { name: "ECDSA", namedCurve: "P-256" },
      false, // non-extractable private key (best practice in WebCrypto; hardware Keystore on Android)
      ["sign", "verify"]
    );
    const rawPub = new Uint8Array(await subtle.exportKey("raw", kp.publicKey));
    const compressed = compressP256Point(rawPub);
    const idFp = await formatIdentityFingerprint(compressed);
    return {
      privateKey: kp.privateKey,
      publicKey: kp.publicKey,
      rawPubB64: b64uEncode(rawPub),
      idPubB64: b64uEncode(compressed),
      idFp
    };
  }

  async function importVerifyPublicKey(rawPubB64) {
    const raw = b64uDecode(rawPubB64);
    return subtle.importKey("raw", raw, { name: "ECDSA", namedCurve: "P-256" }, true, ["verify"]);
  }

  async function generateEphemeralKeypair() {
    const kp = await subtle.generateKey(
      { name: "ECDH", namedCurve: "P-256" },
      false,
      ["deriveBits"]
    );
    const rawPub = new Uint8Array(await subtle.exportKey("raw", kp.publicKey));
    return {
      privateKey: kp.privateKey,
      publicKey: kp.publicKey,
      rawPub,
      rawPubB64: b64uEncode(rawPub),
      compressedB64: b64uEncode(compressP256Point(rawPub))
    };
  }

  // Canonical signed fields for FCLIVE1 QR (explicitly binds `op` per YoBiche Tightening #8)
  function canonicalQrSignInput(payload) {
    return te.encode(
      [
        "FCLIVE1",
        String(payload.v),
        String(payload.sid),
        String(payload.hostIdRawPub),
        String(payload.hostEphRawPub),
        String(payload.bleToken),
        String(payload.op),
        String(payload.exp),
        String(payload.nonce)
      ].join("|")
    );
  }

  async function createExpiringQrInvite({
    hostIdentity,
    hostEph,
    op,
    sid = randomSessionId(),
    ttlSec = C.DEFAULT_QR_TTL_SEC,
    nowSec = Math.floor(Date.now() / 1000)
  }) {
    if (!op || typeof op !== "string") {
      throw new Error("Expiring QR invite requires explicit operation string (`op`)");
    }
    const payload = {
      v: C.PROTOCOL_VERSION,
      sid,
      hostIdPub: hostIdentity.idPubB64,
      hostIdRawPub: hostIdentity.rawPubB64,
      hostEphPub: hostEph.compressedB64,
      hostEphRawPub: hostEph.rawPubB64,
      bleToken: b64uEncode(randomBytes(8)),
      op,
      exp: nowSec + Math.max(10, Math.min(300, Math.floor(ttlSec))),
      nonce: b64uEncode(randomBytes(16))
    };
    const sigBuf = await subtle.sign(
      { name: "ECDSA", hash: "SHA-256" },
      hostIdentity.privateKey,
      canonicalQrSignInput(payload)
    );
    payload.sig = b64uEncode(new Uint8Array(sigBuf));
    const encoded = "FCLIVE1:" + b64uEncode(te.encode(JSON.stringify(payload)));
    return { payload, encoded };
  }

  async function verifyExpiringQrInvite(encoded, { nowSec = Math.floor(Date.now() / 1000), closedSids = null } = {}) {
    if (typeof encoded !== "string" || !encoded.startsWith("FCLIVE1:")) {
      return { ok: false, code: "ERR_BAD_PREFIX", reason: "Not a valid FCLIVE1 invitation." };
    }
    let payload;
    try {
      payload = JSON.parse(td.decode(b64uDecode(encoded.slice("FCLIVE1:".length))));
    } catch (_) {
      return { ok: false, code: "ERR_BAD_JSON", reason: "Malformed FCLIVE1 QR payload." };
    }
    if (!payload || payload.v !== C.PROTOCOL_VERSION || !payload.sid || !payload.op || !payload.sig) {
      return { ok: false, code: "ERR_MISSING_FIELDS", reason: "Invitation missing required signed fields." };
    }
    if (closedSids && closedSids.has(payload.sid)) {
      return { ok: false, code: "ERR_SESSION_CLOSED", reason: "Session is closed or revoked." };
    }
    if (!Number.isFinite(payload.exp) || nowSec > payload.exp) {
      return { ok: false, code: "ERR_QR_EXPIRED", reason: "Session invitation QR has expired." };
    }
    try {
      const pubKey = await importVerifyPublicKey(payload.hostIdRawPub);
      const valid = await subtle.verify(
        { name: "ECDSA", hash: "SHA-256" },
        pubKey,
        b64uDecode(payload.sig),
        canonicalQrSignInput(payload)
      );
      if (!valid) {
        return { ok: false, code: "ERR_BAD_SIG", reason: "QR signature verification failed (possible tampering)." };
      }
    } catch (_) {
      return { ok: false, code: "ERR_BAD_KEY", reason: "Invalid host public key in QR." };
    }
    const hostIdFp = await formatIdentityFingerprint(b64uDecode(payload.hostIdPub));
    return { ok: true, payload, hostIdFp };
  }

  function canonicalHelloSignInput(hello, hostEphRawPub, hostNonce) {
    return te.encode(
      [
        "HELLO",
        String(hello.sid),
        String(hello.op),
        String(hostEphRawPub),
        String(hello.peerEphRawPub),
        String(hostNonce),
        String(hello.peerNonce)
      ].join("|")
    );
  }

  async function createSignedHello({ sid, op, hostEphRawPub, hostNonce, peerIdentity, peerEph, displayName }) {
    const hello = {
      sid,
      op,
      peerIdPub: peerIdentity.idPubB64,
      peerIdRawPub: peerIdentity.rawPubB64,
      peerEphPub: peerEph.compressedB64,
      peerEphRawPub: peerEph.rawPubB64,
      peerNonce: b64uEncode(randomBytes(16)),
      displayName: String(displayName || "Guest").slice(0, 48)
    };
    const sigBuf = await subtle.sign(
      { name: "ECDSA", hash: "SHA-256" },
      peerIdentity.privateKey,
      canonicalHelloSignInput(hello, hostEphRawPub, hostNonce)
    );
    hello.sig = b64uEncode(new Uint8Array(sigBuf));
    return hello;
  }

  async function verifySignedHello(hello, expectedSid, expectedOp, hostEphRawPub, hostNonce) {
    if (!hello || hello.sid !== expectedSid || hello.op !== expectedOp || !hello.sig) {
      return { ok: false, code: "ERR_HELLO_MISMATCH" };
    }
    try {
      const pub = await importVerifyPublicKey(hello.peerIdRawPub);
      const valid = await subtle.verify(
        { name: "ECDSA", hash: "SHA-256" },
        pub,
        b64uDecode(hello.sig),
        canonicalHelloSignInput(hello, hostEphRawPub, hostNonce)
      );
      if (!valid) return { ok: false, code: "ERR_HELLO_BAD_SIG" };
      const peerIdFp = await formatIdentityFingerprint(b64uDecode(hello.peerIdPub));
      return { ok: true, peerIdFp };
    } catch (_) {
      return { ok: false, code: "ERR_HELLO_BAD_KEY" };
    }
  }

  // Derive directional AES-256-GCM keys + 6-digit SAS bound to identities, ephemerals, sid, and op
  async function deriveSessionKeys({
    myEphPrivateKey,
    remoteEphRawPubB64,
    sid,
    op,
    hostIdPubB64,
    peerIdPubB64,
    hostEphPubB64,
    peerEphPubB64,
    hostNonce,
    peerNonce,
    epoch = 1
  }) {
    const remotePub = await subtle.importKey(
      "raw",
      b64uDecode(remoteEphRawPubB64),
      { name: "ECDH", namedCurve: "P-256" },
      false,
      []
    );
    const sharedBits = await subtle.deriveBits({ name: "ECDH", public: remotePub }, myEphPrivateKey, 256);
    const ikm = await subtle.importKey("raw", sharedBits, "HKDF", false, ["deriveKey", "deriveBits"]);
    const salt = te.encode([sid, op, String(epoch), hostNonce, peerNonce].join("|"));

    const keyH2P = await subtle.deriveKey(
      { name: "HKDF", hash: "SHA-256", salt, info: te.encode("flexcapades-ble-v1:h2p") },
      ikm,
      { name: "AES-GCM", length: 256 },
      false,
      ["encrypt", "decrypt"]
    );
    const keyP2H = await subtle.deriveKey(
      { name: "HKDF", hash: "SHA-256", salt, info: te.encode("flexcapades-ble-v1:p2h") },
      ikm,
      { name: "AES-GCM", length: 256 },
      false,
      ["encrypt", "decrypt"]
    );

    const sasInfo = te.encode(
      ["flexcapades-ble-v1:sas", sid, op, hostIdPubB64, peerIdPubB64, hostEphPubB64, peerEphPubB64].join("|")
    );
    const sasBits = new Uint8Array(
      await subtle.deriveBits({ name: "HKDF", hash: "SHA-256", salt, info: sasInfo }, ikm, 32)
    );
    const sasNum =
      (((sasBits[0] << 24) | (sasBits[1] << 16) | (sasBits[2] << 8) | sasBits[3]) >>> 0) % 1000000;
    const sasStr = String(sasNum).padStart(6, "0");
    const sas = sasStr.slice(0, 3) + "-" + sasStr.slice(3, 6);

    return { keyH2P, keyP2H, sas, epoch };
  }

  // Deterministic 96-bit AEAD nonce: epoch(32) || direction(8) || seq(56)
  function buildAeadNonce(epoch, direction, seq) {
    const seqBig = BigInt(seq);
    if (seqBig < 0n || seqBig > 0x00ffffffffffffffn) {
      throw new Error("seq out of 56-bit range");
    }
    const nonce = new Uint8Array(12);
    const dv = new DataView(nonce.buffer);
    dv.setUint32(0, epoch >>> 0, false);
    nonce[4] = direction & 0xff;
    for (let i = 0; i < 7; i++) {
      nonce[11 - i] = Number((seqBig >> BigInt(i * 8)) & 0xffn);
    }
    return nonce;
  }

  function buildAad(sid, epoch, direction, msgType, seq) {
    return te.encode(`${sid}|${epoch}|${direction}|${msgType}|${String(seq)}`);
  }

  // Traffic padding: [len(4B BE) || payload || random padding] -> next bucket in PADDING_BUCKETS
  function padToTrafficBucket(plainBytes) {
    const rawLen = plainBytes.length;
    const minNeeded = 4 + rawLen;
    let target = C.PADDING_BUCKETS[C.PADDING_BUCKETS.length - 1];
    for (const b of C.PADDING_BUCKETS) {
      if (minNeeded <= b) {
        target = b;
        break;
      }
    }
    if (minNeeded > target) {
      target = Math.ceil(minNeeded / 1024) * 1024;
    }
    const out = new Uint8Array(target);
    const dv = new DataView(out.buffer);
    dv.setUint32(0, rawLen >>> 0, false);
    out.set(plainBytes, 4);
    if (target > minNeeded) {
      out.set(randomBytes(target - minNeeded), minNeeded);
    }
    return out;
  }

  function unpadTrafficBucket(paddedBytes) {
    if (paddedBytes.length < 4) throw new Error("Corrupted padded frame");
    const dv = new DataView(paddedBytes.buffer, paddedBytes.byteOffset, paddedBytes.byteLength);
    const rawLen = dv.getUint32(0, false);
    if (rawLen > paddedBytes.length - 4) throw new Error("Invalid padded length");
    return paddedBytes.subarray(4, 4 + rawLen);
  }

  async function encryptEnvelope({ key, sid, epoch, direction, msgType, seq, plaintextObj }) {
    const plainBytes = te.encode(JSON.stringify(plaintextObj));
    const padded = padToTrafficBucket(plainBytes);
    const nonce = buildAeadNonce(epoch, direction, seq);
    const aad = buildAad(sid, epoch, direction, msgType, seq);
    const ct = new Uint8Array(
      await subtle.encrypt({ name: "AES-GCM", iv: nonce, additionalData: aad, tagLength: 128 }, key, padded)
    );
    return ct;
  }

  async function decryptEnvelope({ key, sid, epoch, direction, msgType, seq, ciphertext }) {
    const nonce = buildAeadNonce(epoch, direction, seq);
    const aad = buildAad(sid, epoch, direction, msgType, seq);
    const padded = new Uint8Array(
      await subtle.decrypt({ name: "AES-GCM", iv: nonce, additionalData: aad, tagLength: 128 }, key, ciphertext)
    );
    const plainBytes = unpadTrafficBucket(padded);
    return JSON.parse(td.decode(plainBytes));
  }

  // Binary chunker with 15-byte header (7-byte wire seq matching 56-bit AEAD nonce)
  function chunkFrame({ msgType, flags, epoch, seq, payload, mtu = 247 }) {
    const attPayloadMax = Math.max(20, Math.min(514, Math.floor(mtu) - 3));
    const maxDataPerChunk = Math.max(5, attPayloadMax - C.FRAME_HEADER_BYTES);
    const seqBig = BigInt(seq);
    const totalChunks = Math.max(1, Math.ceil(payload.length / maxDataPerChunk));
    const chunks = [];
    for (let idx = 0; idx < totalChunks; idx++) {
      const slice = payload.subarray(idx * maxDataPerChunk, (idx + 1) * maxDataPerChunk);
      const buf = new Uint8Array(C.FRAME_HEADER_BYTES + slice.length);
      buf[0] = C.PROTOCOL_VERSION;
      buf[1] = msgType & 0xff;
      buf[2] = flags & 0xff;
      buf[3] = epoch & 0xff;
      for (let b = 0; b < 7; b++) {
        buf[10 - b] = Number((seqBig >> BigInt(b * 8)) & 0xffn);
      }
      buf[11] = (idx >>> 8) & 0xff;
      buf[12] = idx & 0xff;
      buf[13] = (totalChunks >>> 8) & 0xff;
      buf[14] = totalChunks & 0xff;
      buf.set(slice, C.FRAME_HEADER_BYTES);
      chunks.push(buf);
    }
    return chunks;
  }

  function parseChunkHeader(chunk) {
    if (!(chunk instanceof Uint8Array) || chunk.length < C.FRAME_HEADER_BYTES) {
      throw new Error("Chunk shorter than 15-byte frame header");
    }
    const version = chunk[0];
    if (version !== C.PROTOCOL_VERSION) throw new Error(`Unsupported protocol version ${version}`);
    let seq = 0n;
    for (let i = 0; i < 7; i++) {
      seq = (seq << 8n) | BigInt(chunk[4 + i]);
    }
    const chunkIdx = (chunk[11] << 8) | chunk[12];
    const chunkCount = (chunk[13] << 8) | chunk[14];
    if (chunkCount === 0 || chunkIdx >= chunkCount) {
      throw new Error("Invalid chunk index/count");
    }
    return {
      version,
      msgType: chunk[1],
      flags: chunk[2],
      epoch: chunk[3],
      seq,
      chunkIdx,
      chunkCount,
      data: chunk.subarray(C.FRAME_HEADER_BYTES)
    };
  }

  class ChunkReassembler {
    constructor() {
      this._pending = new Map();
    }
    push(rawChunk) {
      const hdr = parseChunkHeader(rawChunk);
      const key = `${hdr.epoch}:${hdr.msgType}:${hdr.seq.toString()}`;
      let rec = this._pending.get(key);
      if (!rec) {
        rec = { hdr, parts: new Array(hdr.chunkCount), received: 0 };
        this._pending.set(key, rec);
      }
      if (rec.hdr.chunkCount !== hdr.chunkCount) {
        this._pending.delete(key);
        throw new Error("Mismatched chunkCount on reassembly (fail closed)");
      }
      if (!rec.parts[hdr.chunkIdx]) {
        rec.parts[hdr.chunkIdx] = hdr.data;
        rec.received++;
      }
      if (rec.received === hdr.chunkCount) {
        this._pending.delete(key);
        return {
          version: hdr.version,
          msgType: hdr.msgType,
          flags: hdr.flags,
          epoch: hdr.epoch,
          seq: hdr.seq,
          payload: concatBytes(...rec.parts)
        };
      }
      return null;
    }
    clear() {
      this._pending.clear();
    }
  }

  // YoBiche Tightening #3: 64-slot sliding replay window bitmap (supports reordering & safe retransmit
  // while strictly rejecting duplicate replays).
  class ReplayWindow {
    constructor(windowSize = C.REPLAY_WINDOW_SIZE) {
      this.windowSize = BigInt(windowSize);
      this.highestSeq = 0n;
      this.bitmap = 0n;
      this.initialized = false;
    }
    checkAndAccept(seqInput) {
      const seq = BigInt(seqInput);
      if (seq <= 0n) return false;
      if (!this.initialized) {
        this.highestSeq = seq;
        this.bitmap = 1n;
        this.initialized = true;
        return true;
      }
      if (seq > this.highestSeq) {
        const shift = seq - this.highestSeq;
        if (shift >= this.windowSize) {
          this.bitmap = 1n;
        } else {
          const mask = (1n << this.windowSize) - 1n;
          this.bitmap = ((this.bitmap << shift) | 1n) & mask;
        }
        this.highestSeq = seq;
        return true;
      }
      const diff = this.highestSeq - seq;
      if (diff >= this.windowSize) {
        return false; // Too old — outside sliding window
      }
      const bit = 1n << diff;
      if ((this.bitmap & bit) !== 0n) {
        return false; // Duplicate replay!
      }
      this.bitmap |= bit;
      return true;
    }
    reset() {
      this.highestSeq = 0n;
      this.bitmap = 0n;
      this.initialized = false;
    }
  }

  return Object.freeze({
    b64uEncode,
    b64uDecode,
    concatBytes,
    randomBytes,
    randomSessionId,
    sha256,
    formatIdentityFingerprint,
    generateIdentityKeypair,
    importVerifyPublicKey,
    generateEphemeralKeypair,
    createExpiringQrInvite,
    verifyExpiringQrInvite,
    createSignedHello,
    verifySignedHello,
    deriveSessionKeys,
    buildAeadNonce,
    padToTrafficBucket,
    unpadTrafficBucket,
    encryptEnvelope,
    decryptEnvelope,
    chunkFrame,
    parseChunkHeader,
    ChunkReassembler,
    ReplayWindow
  });
});
