/**
 * FlexCapades BLE Live Sync — Stage 1 Host & Peer Session Engine
 *
 * Implements:
 *  - Multi-device Host peer map (`Map<peerId, PeerSession>`) replacing single-device BLE model
 *  - Authenticated handshake: FCLIVE1 expiring QR (with signed `op`) -> signed HELLO ->
 *    ECDH-P256 + HKDF-SHA256 + 6-digit SAS -> explicit mutual approval (`AUTH_OK`) before
 *    ANY profile byte is transmitted (Zero profile bytes before both approve!)
 *  - Veil-at-egress gate via canonical `veilFilterFn` (`sxVeilFilterAllowedIds`):
 *      * Veiled topics and unshared personal notes (`shared !== true`) NEVER enter wire frames
 *      * Editing a Veiled topic mid-session emits ZERO BLE packets (Acceptance Test a)
 *      * Veil exclusion count is sender-only and NEVER transmitted on the wire (Acceptance Test b)
 *      * Mid-session Veil tightening sends `WITHDRAW_TOPIC` ONLY to peers who actually received
 *        that topic (per-peer delivery tracking, Acceptance Test e) with verbatim irrevocability notice
 *  - 64-slot sliding replay window + 7-byte wire seq matching 56-bit AEAD nonce
 *  - Peer removal: drops peer, increments epoch, runs REKEY(epoch+1) with remaining peers,
 *    rotates `bleToken`, and adds old `sid` to closed-session blocklist (Tightening #9)
 *  - 3-6 phone Careful Confer Committed-Snapshot Rounds (D022 Option A + Tightening #7):
 *      * Frozen snapshots per round, unanimous next-round approval, max rounds cap,
 *        bucketed diff notices (never exact counts to peers), mandatory Host-RAM disclosure
 *  - Honest teardown distinction: JS web layer drops references + closes session + blocklists sid;
 *    "saved to device" vs "live session copy" kept explicitly distinct (Tightening #6)
 *
 * PROTOTYPE ONLY — NOT FOR PRODUCTION DEPLOYMENT (D022).
 */
(function (root, factory) {
  if (typeof module === "object" && module.exports) {
    module.exports = factory(
      require("./protocol-constants.js"),
      require("./crypto-handshake.js")
    );
  } else {
    root.FlexCapadesBleSession = factory(
      root.FlexCapadesBleConstants,
      root.FlexCapadesBleCrypto
    );
  }
})(typeof globalThis !== "undefined" ? globalThis : this, function (C, Crypto) {
  "use strict";

  const te = new TextEncoder();
  const td = new TextDecoder();

  /**
   * Fail-closed Veil egress sanitizer.
   * Calls the canonical `veilFilterFn(profileId, candidateTopicIdSet)` (e.g. `sxVeilFilterAllowedIds`)
   * and strips all Veiled topics and all unshared personal notes (`shared !== true`).
   * Returns:
   *  - `wirePayload`: safe object to encrypt & transmit (contains NO excluded count!)
   *  - `localSummary`: sender-only disclosure summary (NEVER transmitted on wire)
   */
  function applyVeilEgressStrip(profile, veilFilterFn) {
    if (typeof veilFilterFn !== "function") {
      throw new Error("Fail-closed: canonical Veil egress filter function is required");
    }
    const ratings = (profile && profile.ratings) || {};
    const notes = (profile && profile.notes) || {};
    const annotations = (profile && profile.annotations) || {};
    const candidateIds = new Set(Object.keys(ratings));

    const allowedIds = veilFilterFn(profile.id, candidateIds);
    if (!(allowedIds instanceof Set)) {
      throw new Error("Fail-closed: Veil egress filter must return a Set of allowed topic IDs");
    }

    const safeRatings = {};
    const safeNotes = {};
    const safeAnnotations = {};
    let sharedTopicCount = 0;

    for (const tid of candidateIds) {
      if (!allowedIds.has(tid)) continue;
      safeRatings[tid] = ratings[tid];
      sharedTopicCount++;
      if (annotations[tid]) safeAnnotations[tid] = annotations[tid];
      const noteRec = notes[tid];
      if (noteRec && noteRec.shared === true && typeof noteRec.text === "string" && noteRec.text.trim()) {
        safeNotes[tid] = noteRec.text.trim();
      }
    }

    const excludedByVeilCount = candidateIds.size - sharedTopicCount;

    return {
      allowedIds,
      // Wire-safe snapshot: strictly omits excludedByVeilCount and any Veiled/unshared data!
      wirePayload: {
        profileId: profile.id,
        displayName: String(profile.displayName || "Participant").slice(0, 48),
        skinId: String(profile.skinId || "sexcapades"),
        ratings: safeRatings,
        annotations: safeAnnotations,
        sharedNotes: safeNotes
      },
      // Sender-only UI summary (never serialized on wire)
      localSummary: {
        sharedCount: sharedTopicCount,
        excludedByVeilCount,
        text: `Sharing ${sharedTopicCount} rated topics · ${excludedByVeilCount} excluded by Veil`
      }
    };
  }

  /**
   * Build an optional Printed Sync Card identity record (D022 Decision #3).
   * Purely additive and opt-in; static QR payload stays untouched.
   */
  function buildOptInSyncCardIdentityRecord(identityKeypair, { optIn = false } = {}) {
    if (!optIn) {
      return {
        included: false,
        record: null,
        disclosure: C.DISCLOSURES.SYNC_CARD_IDENTITY_LINKABILITY
      };
    }
    return {
      included: true,
      record: {
        idPub: identityKeypair.idPubB64,
        idFp: identityKeypair.idFp
      },
      disclosure: C.DISCLOSURES.SYNC_CARD_IDENTITY_LINKABILITY
    };
  }

  /**
   * Base transport-agnostic node (subclassed by BleLiveSyncHost and BleLiveSyncPeer).
   */
  class BleEndpointBase {
    constructor({
      identity,
      profile,
      veilFilterFn,
      transportSend, // (targetId, chunkUint8Array) => void
      mtu = 247,
      onEvent = () => {}
    }) {
      if (typeof veilFilterFn !== "function") {
        throw new Error("Fail-closed: veilFilterFn is required");
      }
      this.identity = identity;
      this.profile = profile;
      this.veilFilterFn = veilFilterFn;
      this.transportSend = transportSend;
      this.mtu = mtu;
      this.onEvent = onEvent;
      this.rev = 0;
      this.deltaRing = [];
      this.closedSids = new Set();
      this.liveSessionCopies = new Map(); // ephemeral session copies (cleared on leave/close)
      this.savedDeviceCopies = new Map(); // explicitly user-saved copies (persist across leave)
      this._lastVeilAllowed = new Set();
      this.deliveredTopicsByPeer = new Map(); // peerId -> Set<topicId> (Tightening #9)
    }

    getLocalDisclosureSummary() {
      return applyVeilEgressStrip(this.profile, this.veilFilterFn).localSummary;
    }

    _recordDeliveredTopics(peerId, topicIds) {
      let set = this.deliveredTopicsByPeer.get(peerId);
      if (!set) {
        set = new Set();
        this.deliveredTopicsByPeer.set(peerId, set);
      }
      for (const tid of topicIds) set.add(tid);
    }

    _hasDeliveredTopic(peerId, tid) {
      const set = this.deliveredTopicsByPeer.get(peerId);
      return Boolean(set && set.has(tid));
    }

    _clearDeliveredTopic(peerId, tid) {
      const set = this.deliveredTopicsByPeer.get(peerId);
      if (set) set.delete(tid);
    }

    async _sendEncrypted({ targetId, key, sid, epoch, direction, msgType, seq, obj, flags = C.FRAME_FLAGS.ENCRYPTED }) {
      const ct = await Crypto.encryptEnvelope({
        key,
        sid,
        epoch,
        direction,
        msgType,
        seq,
        plaintextObj: obj
      });
      const chunks = Crypto.chunkFrame({
        msgType,
        flags,
        epoch,
        seq,
        payload: ct,
        mtu: this.mtu
      });
      for (const ch of chunks) {
        this.transportSend(targetId, ch);
      }
      return chunks.length;
    }

    _sendPlainControl({ targetId, epoch, msgType, seq, obj }) {
      const bytes = te.encode(JSON.stringify(obj));
      const chunks = Crypto.chunkFrame({
        msgType,
        flags: C.FRAME_FLAGS.NONE,
        epoch,
        seq,
        payload: bytes,
        mtu: this.mtu
      });
      for (const ch of chunks) {
        this.transportSend(targetId, ch);
      }
      return chunks.length;
    }

    savePeerCopyToDevice(peerId) {
      const live = this.liveSessionCopies.get(peerId);
      if (!live) return false;
      this.savedDeviceCopies.set(peerId, JSON.parse(JSON.stringify(live)));
      return true;
    }
  }

  /**
   * Android-first Host (BLE GATT Server / Peripheral) supporting 1..5 simultaneous peers.
   */
  class BleLiveSyncHost extends BleEndpointBase {
    constructor(opts) {
      super(opts);
      this.op = opts.op || "careful-confer:common";
      this.mode = opts.mode || "full-live"; // "full-live" | "careful-confer-host-ram" | "ecdh-psi-2p"
      this.epoch = 1;
      this.sid = null;
      this.hostEph = null;
      this.qrInvite = null;
      this.peers = new Map(); // peerId -> PeerLinkState
      this.locked = false;
      // 3-6 phone Careful Confer Committed-Snapshot Rounds state (D022 Option A + Tightening #7)
      this.conferRound = 0;
      this.lastRoundAtMs = 0;
      this.roundLockedSnapshots = new Map(); // peerId -> frozen Veil-cleared snapshot
      this.pendingRoundApprovals = new Set();
      this.pendingLocalDrafts = new Map(); // peerId -> count of changed topics since last round
      this.teardownNote =
        "Web-layer teardown drops CryptoKey references, closes GATT server, and blocklists sid; cryptographic zeroization requires native Android Keystore / iOS Secure Enclave.";
    }

    async startSession({ ttlSec = C.DEFAULT_QR_TTL_SEC, nowSec = Math.floor(Date.now() / 1000) } = {}) {
      this.hostEph = await Crypto.generateEphemeralKeypair();
      this.qrInvite = await Crypto.createExpiringQrInvite({
        hostIdentity: this.identity,
        hostEph: this.hostEph,
        op: this.op,
        ttlSec,
        nowSec
      });
      this.sid = this.qrInvite.payload.sid;
      this.epoch = 1;
      this.locked = false;
      this._lastVeilAllowed = applyVeilEgressStrip(this.profile, this.veilFilterFn).allowedIds;
      this.onEvent("session_started", {
        sid: this.sid,
        op: this.op,
        bleToken: this.qrInvite.payload.bleToken,
        exp: this.qrInvite.payload.exp
      });
      return this.qrInvite;
    }

    lockRoom() {
      this.locked = true;
    }

    async receiveChunk(peerId, rawChunk) {
      let peer = this.peers.get(peerId);
      if (!peer) {
        peer = {
          peerId,
          reassembler: new Crypto.ChunkReassembler(),
          replayWindow: new Crypto.ReplayWindow(),
          nextSendSeq: 1n,
          epoch: this.epoch,
          state: "awaiting_hello", // awaiting_hello -> awaiting_approval -> active -> removed
          hostApproved: false,
          peerApproved: false,
          sas: null,
          keyH2P: null,
          keyP2H: null,
          peerIdPub: null,
          peerIdFp: null,
          peerEphPub: null,
          peerEphRawPub: null,
          peerNonce: null,
          displayName: null
        };
        this.peers.set(peerId, peer);
      }

      if (peer.state === "removed") {
        this.onEvent("rejected_removed_peer", { peerId });
        return { accepted: false, code: "ERR_PEER_REMOVED" };
      }

      const frame = peer.reassembler.push(rawChunk);
      if (!frame) return { accepted: true, partial: true };

      if (frame.msgType === C.MSG_TYPE.HELLO && peer.state === "awaiting_hello") {
        if (this.locked) {
          return { accepted: false, code: "ERR_ROOM_LOCKED" };
        }
        const hello = JSON.parse(td.decode(frame.payload));
        if (this.closedSids.has(hello.sid)) {
          this.onEvent("hello_rejected", { peerId, code: "ERR_SESSION_CLOSED" });
          return { accepted: false, code: "ERR_SESSION_CLOSED" };
        }
        const check = await Crypto.verifySignedHello(
          hello,
          this.sid,
          this.op,
          this.hostEph.rawPubB64,
          this.qrInvite.payload.nonce
        );
        if (!check.ok) {
          this.onEvent("hello_rejected", { peerId, code: check.code });
          return { accepted: false, code: check.code };
        }
        const derived = await Crypto.deriveSessionKeys({
          myEphPrivateKey: this.hostEph.privateKey,
          remoteEphRawPubB64: hello.peerEphRawPub,
          sid: this.sid,
          op: this.op,
          hostIdPubB64: this.identity.idPubB64,
          peerIdPubB64: hello.peerIdPub,
          hostEphPubB64: this.hostEph.compressedB64,
          peerEphPubB64: hello.peerEphPub,
          hostNonce: this.qrInvite.payload.nonce,
          peerNonce: hello.peerNonce,
          epoch: this.epoch
        });
        peer.peerIdPub = hello.peerIdPub;
        peer.peerIdFp = check.peerIdFp;
        peer.peerEphPub = hello.peerEphPub;
        peer.peerEphRawPub = hello.peerEphRawPub;
        peer.peerNonce = hello.peerNonce;
        peer.displayName = hello.displayName;
        peer.keyH2P = derived.keyH2P;
        peer.keyP2H = derived.keyP2H;
        peer.sas = derived.sas;
        peer.epoch = this.epoch;
        peer.state = "awaiting_approval";
        this.onEvent("join_request", {
          peerId,
          displayName: peer.displayName,
          peerIdFp: peer.peerIdFp,
          sas: peer.sas,
          disclosure: C.DISCLOSURES.HELLO_IDENTITY_NOTICE
        });
        return { accepted: true, sas: peer.sas };
      }

      // All post-HELLO messages MUST be encrypted & pass sliding replay window + epoch check
      if (!peer.keyP2H || (frame.flags & C.FRAME_FLAGS.ENCRYPTED) === 0) {
        return { accepted: false, code: "ERR_UNENCRYPTED_REJECTED" };
      }
      if (frame.epoch !== peer.epoch) {
        this.onEvent("epoch_mismatch", { peerId, got: frame.epoch, expected: peer.epoch });
        return { accepted: false, code: "ERR_EPOCH_MISMATCH" };
      }
      if (!peer.replayWindow.checkAndAccept(frame.seq)) {
        this.onEvent("replay_rejected", { peerId, seq: frame.seq.toString() });
        return { accepted: false, code: "ERR_REPLAY_REJECTED" };
      }

      let body;
      try {
        body = await Crypto.decryptEnvelope({
          key: peer.keyP2H,
          sid: this.sid,
          epoch: peer.epoch,
          direction: C.DIRECTION.PEER_TO_HOST,
          msgType: frame.msgType,
          seq: frame.seq,
          ciphertext: frame.payload
        });
      } catch (_) {
        this.onEvent("aead_failed", { peerId, seq: frame.seq.toString() });
        return { accepted: false, code: "ERR_AEAD_VERIFY_FAILED" };
      }

      if (frame.msgType === C.MSG_TYPE.AUTH_OK) {
        if (body.sas !== peer.sas || body.op !== this.op) {
          // SAS mismatch — fail closed immediately, zero profile bytes ever sent
          peer.state = "removed";
          this.onEvent("sas_mismatch", { peerId });
          return { accepted: false, code: "ERR_SAS_MISMATCH" };
        }
        peer.peerApproved = true;
        await this._maybeActivatePeer(peer);
        return { accepted: true, type: "AUTH_OK" };
      }

      if (frame.msgType === C.MSG_TYPE.AUTH_DENY) {
        peer.state = "removed";
        this.peers.delete(peerId);
        this.onEvent("peer_denied", { peerId });
        return { accepted: true, type: "AUTH_DENY" };
      }

      // Reject ANY profile / sync / withdraw traffic before BOTH sides approved!
      if (peer.state !== "active") {
        return { accepted: false, code: "ERR_NOT_AUTHORIZED" };
      }

      if (frame.msgType === C.MSG_TYPE.FULL_SYNC) {
        this.liveSessionCopies.set(peerId, body.snapshot);
        this.onEvent("peer_full_sync", { peerId, rev: body.rev, topicCount: Object.keys(body.snapshot.ratings || {}).length });
        return { accepted: true, type: "FULL_SYNC" };
      }

      if (frame.msgType === C.MSG_TYPE.DELTA) {
        const snap = this.liveSessionCopies.get(peerId) || { ratings: {}, annotations: {}, sharedNotes: {} };
        snap.ratings[body.topicId] = body.rating;
        if (body.annotation) snap.annotations[body.topicId] = body.annotation;
        if (body.sharedNote) snap.sharedNotes[body.topicId] = body.sharedNote;
        else delete snap.sharedNotes[body.topicId];
        this.liveSessionCopies.set(peerId, snap);
        this.onEvent("peer_delta", { peerId, topicId: body.topicId, rev: body.rev });
        return { accepted: true, type: "DELTA" };
      }

      if (frame.msgType === C.MSG_TYPE.WITHDRAW_TOPIC) {
        const snap = this.liveSessionCopies.get(peerId);
        if (snap && snap.ratings) {
          delete snap.ratings[body.topicId];
          if (snap.annotations) delete snap.annotations[body.topicId];
          if (snap.sharedNotes) delete snap.sharedNotes[body.topicId];
        }
        this.onEvent("peer_withdraw_topic", { peerId, topicId: body.topicId });
        return { accepted: true, type: "WITHDRAW_TOPIC" };
      }

      if (frame.msgType === C.MSG_TYPE.LEAVE) {
        this.liveSessionCopies.delete(peerId);
        this.deliveredTopicsByPeer.delete(peerId);
        this.peers.delete(peerId);
        this.onEvent("peer_left", { peerId });
        return { accepted: true, type: "LEAVE" };
      }

      return { accepted: true, type: frame.msgType, body };
    }

    async approvePeer(peerId, displayedSas) {
      const peer = this.peers.get(peerId);
      if (!peer || peer.state !== "awaiting_approval") {
        throw new Error("Peer not awaiting approval");
      }
      if (displayedSas !== peer.sas) {
        peer.state = "removed";
        await this._sendEncrypted({
          targetId: peerId,
          key: peer.keyH2P,
          sid: this.sid,
          epoch: peer.epoch,
          direction: C.DIRECTION.HOST_TO_PEER,
          msgType: C.MSG_TYPE.AUTH_DENY,
          seq: peer.nextSendSeq++,
          obj: { reason: "ERR_SAS_MISMATCH" }
        });
        return { approved: false, code: "ERR_SAS_MISMATCH" };
      }
      peer.hostApproved = true;
      await this._sendEncrypted({
        targetId: peerId,
        key: peer.keyH2P,
        sid: this.sid,
        epoch: peer.epoch,
        direction: C.DIRECTION.HOST_TO_PEER,
        msgType: C.MSG_TYPE.AUTH_OK,
        seq: peer.nextSendSeq++,
        obj: { sas: peer.sas, op: this.op, hostRamDisclosure: C.DISCLOSURES.HOST_RAM_CAREFUL_CONFER }
      });
      await this._maybeActivatePeer(peer);
      return { approved: true, active: peer.state === "active" };
    }

    async _maybeActivatePeer(peer) {
      if (peer.hostApproved && peer.peerApproved && peer.state === "awaiting_approval") {
        peer.state = "active";
        this.onEvent("peer_active", { peerId: peer.peerId, epoch: peer.epoch });
        if (this.mode === "full-live") {
          await this.sendFullSyncToPeer(peer.peerId);
        }
      }
    }

    async sendFullSyncToPeer(peerId, { topicSubset = null } = {}) {
      const peer = this.peers.get(peerId);
      if (!peer || peer.state !== "active") {
        throw new Error("Fail-closed: cannot send profile bytes to non-active peer");
      }
      const stripped = applyVeilEgressStrip(this.profile, this.veilFilterFn);
      const snapshot = JSON.parse(JSON.stringify(stripped.wirePayload));
      if (topicSubset instanceof Set) {
        for (const tid of Object.keys(snapshot.ratings)) {
          if (!topicSubset.has(tid)) {
            delete snapshot.ratings[tid];
            delete snapshot.annotations[tid];
            delete snapshot.sharedNotes[tid];
          }
        }
      }
      const sentTopicIds = Object.keys(snapshot.ratings);
      this._recordDeliveredTopics(peerId, sentTopicIds);
      this._lastVeilAllowed = stripped.allowedIds;
      await this._sendEncrypted({
        targetId: peerId,
        key: peer.keyH2P,
        sid: this.sid,
        epoch: peer.epoch,
        direction: C.DIRECTION.HOST_TO_PEER,
        msgType: C.MSG_TYPE.FULL_SYNC,
        seq: peer.nextSendSeq++,
        obj: { rev: this.rev, snapshot }
      });
      return { sentTopicCount: sentTopicIds.length, localSummary: stripped.localSummary };
    }

    /**
     * Handle a local rating edit on Host.
     *  - If topic is excluded by Veil -> emits ZERO BLE packets (Acceptance Test a).
     *  - If topic is Veil-cleared -> sends padded encrypted DELTA to active peers.
     */
    async applyLocalRatingEdit(topicId, newRating, { annotation = null, note = null } = {}) {
      this.profile.ratings[topicId] = newRating;
      if (annotation !== null) this.profile.annotations[topicId] = annotation;
      if (note !== null) this.profile.notes[topicId] = note;

      const stripped = applyVeilEgressStrip(this.profile, this.veilFilterFn);
      this._lastVeilAllowed = stripped.allowedIds;

      // Acceptance Test (a): Veiled topic edit emits ZERO BLE packets!
      if (!stripped.allowedIds.has(topicId)) {
        return { emittedPackets: 0, veiled: true };
      }

      if (this.mode === "careful-confer-host-ram") {
        // Committed-Snapshot Rounds: hold edits locally until unanimous Next Round!
        const prev = this.pendingLocalDrafts.get(this.profile.id) || 0;
        this.pendingLocalDrafts.set(this.profile.id, prev + 1);
        return { emittedPackets: 0, heldForNextRound: true };
      }

      this.rev++;
      const deltaObj = {
        rev: this.rev,
        topicId,
        rating: stripped.wirePayload.ratings[topicId],
        annotation: stripped.wirePayload.annotations[topicId] || null,
        sharedNote: stripped.wirePayload.sharedNotes[topicId] || null
      };
      this.deltaRing.push(deltaObj);
      if (this.deltaRing.length > C.DELTA_RING_BUFFER_MAX) this.deltaRing.shift();

      let totalChunks = 0;
      for (const [peerId, peer] of this.peers.entries()) {
        if (peer.state !== "active") continue;
        this._recordDeliveredTopics(peerId, [topicId]);
        totalChunks += await this._sendEncrypted({
          targetId: peerId,
          key: peer.keyH2P,
          sid: this.sid,
          epoch: peer.epoch,
          direction: C.DIRECTION.HOST_TO_PEER,
          msgType: C.MSG_TYPE.DELTA,
          seq: peer.nextSendSeq++,
          obj: deltaObj
        });
      }
      return { emittedPackets: totalChunks, veiled: false, rev: this.rev };
    }

    /**
     * Handle mid-session Veil tightening (Tightening #9 & Acceptance Test e).
     * Sends `WITHDRAW_TOPIC` STRICTLY to peers who actually received that topic in this session!
     */
    async updateVeilLevel(newVeilLevel) {
      this.profile.veil = newVeilLevel;
      const stripped = applyVeilEgressStrip(this.profile, this.veilFilterFn);
      const newlyHidden = [];
      for (const prevTid of this._lastVeilAllowed) {
        if (!stripped.allowedIds.has(prevTid)) newlyHidden.push(prevTid);
      }
      this._lastVeilAllowed = stripped.allowedIds;

      const sentMap = {}; // tid -> [peerIds notified]
      for (const tid of newlyHidden) {
        sentMap[tid] = [];
        for (const [peerId, peer] of this.peers.entries()) {
          if (peer.state !== "active") continue;
          // Tightening #9: ONLY send WITHDRAW_TOPIC to peers who actually received `tid`!
          if (!this._hasDeliveredTopic(peerId, tid)) continue;
          await this._sendEncrypted({
            targetId: peerId,
            key: peer.keyH2P,
            sid: this.sid,
            epoch: peer.epoch,
            direction: C.DIRECTION.HOST_TO_PEER,
            msgType: C.MSG_TYPE.WITHDRAW_TOPIC,
            seq: peer.nextSendSeq++,
            obj: { topicId: tid }
          });
          this._clearDeliveredTopic(peerId, tid);
          sentMap[tid].push(peerId);
        }
      }
      return {
        newlyHidden,
        sentMap,
        irrevocabilityNotice: newlyHidden.length > 0 ? C.DISCLOSURES.WITHDRAW_IRREVOCABILITY : null
      };
    }

    /**
     * Remove a peer & harden the remaining circle (YoBiche Tightening #9):
     *  1. Drop removed peer & erase its live session copy
     *  2. Blocklist the old `sid` & rotate `bleToken` so the photographed QR can never rejoin
     *  3. Increment `epoch` (`epoch + 1`) and run fresh ephemeral `REKEY(epoch+1)` with every remaining peer
     */
    async removePeerAndRekey(removedPeerId, { nowSec = Math.floor(Date.now() / 1000) } = {}) {
      const removed = this.peers.get(removedPeerId);
      if (removed) {
        removed.state = "removed";
        removed.keyH2P = null;
        removed.keyP2H = null;
        this.peers.delete(removedPeerId);
      }
      this.liveSessionCopies.delete(removedPeerId);
      this.deliveredTopicsByPeer.delete(removedPeerId);

      // Blocklist old sid & rotate bleToken + fresh invite
      const oldSid = this.sid;
      if (oldSid) this.closedSids.add(oldSid);
      this.epoch++;
      const newHostEph = await Crypto.generateEphemeralKeypair();
      const oldInvite = this.qrInvite;
      this.hostEph = newHostEph;
      this.qrInvite = await Crypto.createExpiringQrInvite({
        hostIdentity: this.identity,
        hostEph: newHostEph,
        op: this.op,
        nowSec
      });
      const newSid = this.qrInvite.payload.sid;
      const rekeyedPeers = [];
      for (const [peerId, peer] of this.peers.entries()) {
        if (peer.state !== "active") continue;
        const oldKeyH2P = peer.keyH2P;
        const oldEpoch = peer.epoch;
        const nextEpoch = this.epoch;
        const rekeyNonce = Crypto.b64uEncode(Crypto.randomBytes(16));
        const newKeys = await Crypto.deriveSessionKeys({
          myEphPrivateKey: newHostEph.privateKey,
          remoteEphRawPubB64: peer.peerEphRawPub,
          sid: newSid,
          op: this.op,
          hostIdPubB64: this.identity.idPubB64,
          peerIdPubB64: peer.peerIdPub,
          hostEphPubB64: newHostEph.compressedB64,
          peerEphPubB64: peer.peerEphPub || "",
          hostNonce: rekeyNonce,
          peerNonce: peer.peerNonce,
          epoch: nextEpoch
        });
        await this._sendEncrypted({
          targetId: peerId,
          key: oldKeyH2P,
          sid: oldSid,
          epoch: oldEpoch,
          direction: C.DIRECTION.HOST_TO_PEER,
          msgType: C.MSG_TYPE.REKEY,
          seq: peer.nextSendSeq++,
          obj: {
            newSid,
            newEpoch: nextEpoch,
            newHostEphRawPub: newHostEph.rawPubB64,
            newHostEphPub: newHostEph.compressedB64,
            rekeyNonce
          }
        });
        peer.epoch = nextEpoch;
        peer.keyH2P = newKeys.keyH2P;
        peer.keyP2H = newKeys.keyP2H;
        peer.replayWindow.reset();
        peer.nextSendSeq = 1n;
        rekeyedPeers.push(peerId);
      }
      this.sid = newSid;

      return {
        oldSid,
        newSid: this.qrInvite.payload.sid,
        oldBleToken: oldInvite ? oldInvite.payload.bleToken : null,
        newBleToken: this.qrInvite.payload.bleToken,
        newEpoch: this.epoch,
        rekeyedPeers
      };
    }

    /**
     * Committed-Snapshot Round coordinator for 3-6 phone Careful Confer (D022 Option A + Tightening #7).
     *  - Enforces unanimous participant approval before running a new round
     *  - Enforces minimum interval & max rounds cap before re-confirmation
     *  - Broadcasts ONLY bucketed diff notices ("a few topics updated" / "several topics updated"),
     *    NEVER exact edit counts to peers!
     */
    runCommittedConferRound({
      approvingPeerIds,
      nowMs = Date.now(),
      reconfirmed = false,
      changedTopicCountBySender = 0
    }) {
      const activeIds = Array.from(this.peers.values())
        .filter((p) => p.state === "active")
        .map((p) => p.peerId);
      for (const pid of activeIds) {
        if (!approvingPeerIds.includes(pid)) {
          return { ok: false, code: "ERR_UNANIMOUS_APPROVAL_REQUIRED" };
        }
      }
      if (this.conferRound >= C.MAX_ROUNDS_BEFORE_RECONFIRM && !reconfirmed) {
        return {
          ok: false,
          code: "ERR_MAX_ROUNDS_RECONFIRM_REQUIRED",
          message: `Reached ${C.MAX_ROUNDS_BEFORE_RECONFIRM} rounds — all participants must re-confirm to continue.`
        };
      }
      if (this.conferRound > 0 && nowMs - this.lastRoundAtMs < C.MIN_ROUND_INTERVAL_MS) {
        return { ok: false, code: "ERR_ROUND_RATE_LIMITED" };
      }
      this.conferRound++;
      this.lastRoundAtMs = nowMs;
      this.pendingLocalDrafts.clear();
      return {
        ok: true,
        round: this.conferRound,
        peerDiffNotice: C.bucketizeDiffCount(changedTopicCountBySender),
        hostRamDisclosure: C.DISCLOSURES.HOST_RAM_CAREFUL_CONFER
      };
    }

    async closeSession() {
      for (const [peerId, peer] of this.peers.entries()) {
        if (peer.state === "active" && peer.keyH2P) {
          await this._sendEncrypted({
            targetId: peerId,
            key: peer.keyH2P,
            sid: this.sid,
            epoch: peer.epoch,
            direction: C.DIRECTION.HOST_TO_PEER,
            msgType: C.MSG_TYPE.CLOSE_SESSION,
            seq: peer.nextSendSeq++,
            obj: { reason: "host_closed" }
          });
        }
        peer.keyH2P = null;
        peer.keyP2H = null;
      }
      if (this.sid) this.closedSids.add(this.sid);
      this.peers.clear();
      this.liveSessionCopies.clear();
      this.deliveredTopicsByPeer.clear();
      this.hostEph = null;
      return { closed: true, note: this.teardownNote };
    }
  }

  /**
   * Peer Endpoint (works both in native Android/iOS shell and in stock Android Chrome Web Bluetooth).
   */
  class BleLiveSyncPeer extends BleEndpointBase {
    constructor(opts) {
      super(opts);
      this.peerId = opts.peerId || opts.profile.id;
      this.reassembler = new Crypto.ChunkReassembler();
      this.replayWindow = new Crypto.ReplayWindow();
      this.nextSendSeq = 1n;
      this.epoch = 1;
      this.sid = null;
      this.op = null;
      this.peerEph = null;
      this.peerNonce = null;
      this.hostIdPub = null;
      this.hostIdFp = null;
      this.hostEphPub = null;
      this.keyH2P = null;
      this.keyP2H = null;
      this.sas = null;
      this.hostApproved = false;
      this.peerApproved = false;
      this.state = "idle"; // idle -> awaiting_approval -> active -> closed
      this.knownSyncCardPubs = new Map(); // idPubB64 -> label
      this.receivedHostDisclosure = null;
    }

    registerKnownSyncCard(idPubB64, label) {
      this.knownSyncCardPubs.set(idPubB64, label);
    }

    async joinFromQr(encodedQr, { nowSec = Math.floor(Date.now() / 1000) } = {}) {
      const verified = await Crypto.verifyExpiringQrInvite(encodedQr, {
        nowSec,
        closedSids: this.closedSids
      });
      if (!verified.ok) {
        return verified;
      }
      const inv = verified.payload;
      this.sid = inv.sid;
      this.op = inv.op;
      this.epoch = 1;
      this.hostIdPub = inv.hostIdPub;
      this.hostIdFp = verified.hostIdFp;
      this.hostEphPub = inv.hostEphPub;
      this.peerEph = await Crypto.generateEphemeralKeypair();

      const hello = await Crypto.createSignedHello({
        sid: inv.sid,
        op: inv.op,
        hostEphRawPub: inv.hostEphRawPub,
        hostNonce: inv.nonce,
        peerIdentity: this.identity,
        peerEph: this.peerEph,
        displayName: this.profile.displayName
      });
      this.peerNonce = hello.peerNonce;

      const derived = await Crypto.deriveSessionKeys({
        myEphPrivateKey: this.peerEph.privateKey,
        remoteEphRawPubB64: inv.hostEphRawPub,
        sid: inv.sid,
        op: inv.op,
        hostIdPubB64: inv.hostIdPub,
        peerIdPubB64: this.identity.idPubB64,
        hostEphPubB64: inv.hostEphPub,
        peerEphPubB64: this.peerEph.compressedB64,
        hostNonce: inv.nonce,
        peerNonce: hello.peerNonce,
        epoch: 1
      });
      this.keyH2P = derived.keyH2P;
      this.keyP2H = derived.keyP2H;
      this.sas = derived.sas;
      this.state = "awaiting_approval";
      this._lastVeilAllowed = applyVeilEgressStrip(this.profile, this.veilFilterFn).allowedIds;

      // Send signed HELLO (contains zero profile bytes!)
      this._sendPlainControl({
        targetId: "host",
        epoch: 1,
        msgType: C.MSG_TYPE.HELLO,
        seq: 0n,
        obj: hello
      });

      const syncCardVerified = this.knownSyncCardPubs.has(inv.hostIdPub);
      const localSummary = this.getLocalDisclosureSummary();
      return {
        ok: true,
        sid: this.sid,
        op: this.op,
        sas: this.sas,
        hostIdFp: this.hostIdFp,
        syncCardVerified,
        localDisclosureSummary: localSummary.text,
        helloDisclosure: C.DISCLOSURES.HELLO_IDENTITY_NOTICE
      };
    }

    async confirmJoin(enteredOrDisplayedSas) {
      if (this.state !== "awaiting_approval") {
        throw new Error("Peer not awaiting SAS confirmation");
      }
      if (enteredOrDisplayedSas !== this.sas) {
        // Acceptance Test (c): SAS mismatch -> send AUTH_DENY, transmit ZERO profile bytes!
        await this._sendEncrypted({
          targetId: "host",
          key: this.keyP2H,
          sid: this.sid,
          epoch: this.epoch,
          direction: C.DIRECTION.PEER_TO_HOST,
          msgType: C.MSG_TYPE.AUTH_DENY,
          seq: this.nextSendSeq++,
          obj: { reason: "ERR_SAS_MISMATCH" }
        });
        this.state = "closed";
        this.keyH2P = null;
        this.keyP2H = null;
        return { confirmed: false, code: "ERR_SAS_MISMATCH", profileBytesSent: 0 };
      }

      this.peerApproved = true;
      await this._sendEncrypted({
        targetId: "host",
        key: this.keyP2H,
        sid: this.sid,
        epoch: this.epoch,
        direction: C.DIRECTION.PEER_TO_HOST,
        msgType: C.MSG_TYPE.AUTH_OK,
        seq: this.nextSendSeq++,
        obj: { sas: this.sas, op: this.op }
      });
      await this._maybeActivate();
      return { confirmed: true, active: this.state === "active" };
    }

    async _maybeActivate() {
      if (this.hostApproved && this.peerApproved && this.state === "awaiting_approval") {
        this.state = "active";
        this.onEvent("active", { sid: this.sid, epoch: this.epoch });
      }
    }

    async sendFullSync() {
      if (this.state !== "active") {
        throw new Error("Fail-closed: zero profile bytes permitted before both devices approve");
      }
      const stripped = applyVeilEgressStrip(this.profile, this.veilFilterFn);
      this._lastVeilAllowed = stripped.allowedIds;
      this._recordDeliveredTopics("host", Object.keys(stripped.wirePayload.ratings));
      await this._sendEncrypted({
        targetId: "host",
        key: this.keyP2H,
        sid: this.sid,
        epoch: this.epoch,
        direction: C.DIRECTION.PEER_TO_HOST,
        msgType: C.MSG_TYPE.FULL_SYNC,
        seq: this.nextSendSeq++,
        obj: { rev: this.rev, snapshot: stripped.wirePayload }
      });
      return { sentTopicCount: Object.keys(stripped.wirePayload.ratings).length, localSummary: stripped.localSummary };
    }

    async applyLocalRatingEdit(topicId, newRating, { annotation = null, note = null } = {}) {
      this.profile.ratings[topicId] = newRating;
      if (annotation !== null) this.profile.annotations[topicId] = annotation;
      if (note !== null) this.profile.notes[topicId] = note;
      const stripped = applyVeilEgressStrip(this.profile, this.veilFilterFn);
      this._lastVeilAllowed = stripped.allowedIds;
      if (!stripped.allowedIds.has(topicId) || this.state !== "active") {
        return { emittedPackets: 0, veiled: !stripped.allowedIds.has(topicId) };
      }
      this.rev++;
      this._recordDeliveredTopics("host", [topicId]);
      const chunks = await this._sendEncrypted({
        targetId: "host",
        key: this.keyP2H,
        sid: this.sid,
        epoch: this.epoch,
        direction: C.DIRECTION.PEER_TO_HOST,
        msgType: C.MSG_TYPE.DELTA,
        seq: this.nextSendSeq++,
        obj: {
          rev: this.rev,
          topicId,
          rating: stripped.wirePayload.ratings[topicId],
          annotation: stripped.wirePayload.annotations[topicId] || null,
          sharedNote: stripped.wirePayload.sharedNotes[topicId] || null
        }
      });
      return { emittedPackets: chunks, veiled: false, rev: this.rev };
    }

    async receiveChunk(rawChunk) {
      if (this.state === "closed" || !this.keyH2P) {
        return { accepted: false, code: "ERR_SESSION_CLOSED" };
      }
      const frame = this.reassembler.push(rawChunk);
      if (!frame) return { accepted: true, partial: true };
      if ((frame.flags & C.FRAME_FLAGS.ENCRYPTED) === 0) {
        return { accepted: false, code: "ERR_UNENCRYPTED_REJECTED" };
      }
      if (frame.epoch !== this.epoch) {
        return { accepted: false, code: "ERR_EPOCH_MISMATCH" };
      }
      if (!this.replayWindow.checkAndAccept(frame.seq)) {
        return { accepted: false, code: "ERR_REPLAY_REJECTED" };
      }
      let body;
      try {
        body = await Crypto.decryptEnvelope({
          key: this.keyH2P,
          sid: this.sid,
          epoch: this.epoch,
          direction: C.DIRECTION.HOST_TO_PEER,
          msgType: frame.msgType,
          seq: frame.seq,
          ciphertext: frame.payload
        });
      } catch (_) {
        return { accepted: false, code: "ERR_AEAD_VERIFY_FAILED" };
      }

      if (frame.msgType === C.MSG_TYPE.AUTH_OK) {
        if (body.sas !== this.sas || body.op !== this.op) {
          this.state = "closed";
          return { accepted: false, code: "ERR_SAS_MISMATCH" };
        }
        this.hostApproved = true;
        this.receivedHostDisclosure = body.hostRamDisclosure || null;
        await this._maybeActivate();
        return { accepted: true, type: "AUTH_OK" };
      }
      if (frame.msgType === C.MSG_TYPE.AUTH_DENY) {
        this.state = "closed";
        this.keyH2P = null;
        this.keyP2H = null;
        return { accepted: true, type: "AUTH_DENY" };
      }
      if (frame.msgType === C.MSG_TYPE.REKEY) {
        const nextSid = body.newSid || this.sid;
        if (body.newSid && body.newSid !== this.sid && this.sid) {
          this.closedSids.add(this.sid);
        }
        const newKeys = await Crypto.deriveSessionKeys({
          myEphPrivateKey: this.peerEph.privateKey,
          remoteEphRawPubB64: body.newHostEphRawPub,
          sid: nextSid,
          op: this.op,
          hostIdPubB64: this.hostIdPub,
          peerIdPubB64: this.identity.idPubB64,
          hostEphPubB64: body.newHostEphPub,
          peerEphPubB64: this.peerEph.compressedB64,
          hostNonce: body.rekeyNonce,
          peerNonce: this.peerNonce,
          epoch: body.newEpoch
        });
        this.sid = nextSid;
        this.epoch = body.newEpoch;
        this.keyH2P = newKeys.keyH2P;
        this.keyP2H = newKeys.keyP2H;
        this.replayWindow.reset();
        this.nextSendSeq = 1n;
        this.onEvent("rekeyed", { sid: this.sid, epoch: this.epoch });
        return { accepted: true, type: "REKEY", sid: this.sid, epoch: this.epoch };
      }
      if (frame.msgType === C.MSG_TYPE.FULL_SYNC) {
        this.liveSessionCopies.set("host", body.snapshot);
        return { accepted: true, type: "FULL_SYNC" };
      }
      if (frame.msgType === C.MSG_TYPE.DELTA) {
        const snap = this.liveSessionCopies.get("host") || { ratings: {}, annotations: {}, sharedNotes: {} };
        snap.ratings[body.topicId] = body.rating;
        if (body.annotation) snap.annotations[body.topicId] = body.annotation;
        if (body.sharedNote) snap.sharedNotes[body.topicId] = body.sharedNote;
        this.liveSessionCopies.set("host", snap);
        return { accepted: true, type: "DELTA", topicId: body.topicId };
      }
      if (frame.msgType === C.MSG_TYPE.WITHDRAW_TOPIC) {
        const snap = this.liveSessionCopies.get("host");
        if (snap && snap.ratings) {
          delete snap.ratings[body.topicId];
          if (snap.annotations) delete snap.annotations[body.topicId];
          if (snap.sharedNotes) delete snap.sharedNotes[body.topicId];
        }
        this.onEvent("host_withdraw_topic", { topicId: body.topicId });
        return { accepted: true, type: "WITHDRAW_TOPIC", topicId: body.topicId };
      }
      if (frame.msgType === C.MSG_TYPE.CLOSE_SESSION) {
        this.closedSids.add(this.sid);
        this.liveSessionCopies.clear();
        this.state = "closed";
        this.keyH2P = null;
        this.keyP2H = null;
        return { accepted: true, type: "CLOSE_SESSION" };
      }
      return { accepted: true, type: frame.msgType, body };
    }

    async leaveSession() {
      if (this.state === "active" && this.keyP2H) {
        await this._sendEncrypted({
          targetId: "host",
          key: this.keyP2H,
          sid: this.sid,
          epoch: this.epoch,
          direction: C.DIRECTION.PEER_TO_HOST,
          msgType: C.MSG_TYPE.LEAVE,
          seq: this.nextSendSeq++,
          obj: { reason: "peer_left" }
        });
      }
      if (this.sid) this.closedSids.add(this.sid);
      // Clear ephemeral live session copies while leaving explicitly saved device copies intact (Tightening #6)
      this.liveSessionCopies.clear();
      this.deliveredTopicsByPeer.clear();
      this.state = "closed";
      this.keyH2P = null;
      this.keyP2H = null;
      this.peerEph = null;
      return {
        left: true,
        liveCopiesCleared: true,
        savedCopiesRetained: this.savedDeviceCopies.size
      };
    }
  }

  return Object.freeze({
    applyVeilEgressStrip,
    buildOptInSyncCardIdentityRecord,
    BleLiveSyncHost,
    BleLiveSyncPeer
  });
});
