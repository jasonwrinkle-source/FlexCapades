/**
 * FlexCapades BLE Live Sync — Stage 1 Prototype Automated Verification Suite (D022)
 *
 * Tests the isolated prototype under `ble-prototype/` against the REAL canonical
 * `sxVeilFilterAllowedIds` extracted from `app/js/modules/02o-ratings-scales.js`.
 *
 * Covers all five mandatory YoBiche Stage 1 acceptance tests (a)-(e), all eight
 * accepted BLE privacy tightenings, Reveal's three ECDH-PSI privacy refinements,
 * 3-6 phone Careful Confer Committed-Snapshot Rounds, peer removal/rekeying,
 * Web Bluetooth fallback, and Android Kotlin/Manifest parity.
 */
"use strict";

const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const C = require("../ble-prototype/src/protocol-constants.js");
const Crypto = require("../ble-prototype/src/crypto-handshake.js");
const Psi = require("../ble-prototype/src/ecdh-psi.js");
const Engine = require("../ble-prototype/src/session-engine.js");
const WebBle = require("../ble-prototype/src/web-ble-client.js");

const ROOT = path.resolve(__dirname, "..");

function extractFunction(src, name) {
  const marker = `function ${name}(`;
  const start = src.indexOf(marker);
  assert.ok(start >= 0, `Could not find ${marker}`);
  let p = src.indexOf("(", start);
  let pDepth = 0;
  for (; p < src.length; p++) {
    if (src[p] === "(") pDepth++;
    else if (src[p] === ")") {
      pDepth--;
      if (pDepth === 0) break;
    }
  }
  let i = src.indexOf("{", p);
  assert.ok(i >= 0, `Could not find opening brace for ${name}`);
  let depth = 0;
  let inStr = null;
  let esc = false;
  for (; i < src.length; i++) {
    const ch = src[i];
    if (inStr) {
      if (esc) { esc = false; continue; }
      if (ch === "\\") { esc = true; continue; }
      if (ch === inStr) inStr = null;
      continue;
    }
    if (ch === '"' || ch === "'" || ch === "`") { inStr = ch; continue; }
    if (ch === "/" && src[i + 1] === "/") { i = src.indexOf("\n", i); if (i < 0) break; continue; }
    if (ch === "/" && src[i + 1] === "*") { i = src.indexOf("*/", i + 2) + 1; if (i <= 0) break; continue; }
    if (ch === "{") depth++;
    else if (ch === "}") {
      depth--;
      if (depth === 0) return src.slice(start, i + 1);
    }
  }
  throw new Error(`Unterminated function ${name}`);
}

/**
 * Loads the REAL canonical `sxVeilFilterAllowedIds` directly from app/js/modules/02o-ratings-scales.js
 * and wraps it for a prototype profile object (`{ id, veil, ratings, annotations }`).
 */
function buildRealVeilFilter(profile) {
  const ratingsSrc = readFileSync(path.join(ROOT, "app/js/modules/02o-ratings-scales.js"), "utf8");
  const topicIds = Object.keys(profile.ratings || {});
  const sxNodeRegistry = Object.fromEntries(
    topicIds.map((id) => [id, { id, label: id, branch: "Main", parentId: "cat-main" }])
  );
  const ctx = vm.createContext({
    window: { __SX_ACTIVE_SKIN: "sexcapades" },
    h: [{ name: "Main", topics: topicIds }],
    catId: (name) => "cat-" + name.toLowerCase().replace(/\s+/g, "-"),
    isCatId: (id) => String(id || "").startsWith("cat-"),
    isSubId: (id) => String(id || "").startsWith("sub-"),
    sxNodeRegistry,
    sxNodeById: (id) => sxNodeRegistry[id] || null,
    sxAllTopicIds: () => Object.keys(profile.ratings || {}),
    sxResolveTopicId: (id) => id,
    sxNodeAncestorIds: (id) => (sxNodeRegistry[id] ? [sxNodeRegistry[id].parentId] : []),
    sxClampVeilLevel: (v) => Math.max(-100, Math.min(100, Number(v) || 0)),
    sxIsStanceSkin: () => false,
    sxHasKnownRating: (id) => Boolean(profile.ratings && profile.ratings[id] != null),
    sxIsLimitOrUninterested: (id) => {
      const m = profile.annotations && profile.annotations[id];
      return m === "limit" || m === "notinterested" || m === "redline";
    },
    sxDecodeTopicStance: (id) => {
      const r = profile.ratings && profile.ratings[id];
      if (!r) return { giveKnown: false, receiveKnown: false };
      return {
        give: Number(r.give || 0),
        receive: Number(r.receive || 0),
        giveKnown: Number.isFinite(Number(r.give)),
        receiveKnown: Number.isFinite(Number(r.receive)),
        line: Number.isFinite(Number(r.line)) ? Number(r.line) : null,
        lineKnown: Number.isFinite(Number(r.line))
      };
    },
    vt: { [profile.id]: profile.ratings },
    Qe: { [profile.id]: profile.annotations || {} },
    at: { [profile.id]: {} },
    ft: {},
    gt: {},
    vpt: { [profile.id]: profile.veil },
    vht: { [profile.id]: true }
  });

  vm.runInContext(
    [
      extractFunction(ratingsSrc, "sxMaxBranchTopicScore"),
      extractFunction(ratingsSrc, "sxClampVeilThreshold"),
      extractFunction(ratingsSrc, "sxScoreTopicForVeil"),
      extractFunction(ratingsSrc, "sxIsStructuralNodeId"),
      extractFunction(ratingsSrc, "sxTopicPassesVeil"),
      extractFunction(ratingsSrc, "sxIsBranchVeilShown"),
      extractFunction(ratingsSrc, "sxIsVeilEnabled"),
      extractFunction(ratingsSrc, "sxVeilFilterAllowedIds")
    ].join("\n\n"),
    ctx
  );

  return (profileId, candidateSet) => {
    // Sync dynamic profile edits & veil level into the VM state
    ctx.vt[profileId] = profile.ratings;
    ctx.Qe[profileId] = profile.annotations || {};
    ctx.vpt[profileId] = profile.veil;
    for (const id of candidateSet) {
      if (!ctx.sxNodeRegistry[id]) {
        ctx.sxNodeRegistry[id] = { id, label: id, branch: "Main", parentId: "cat-main" };
        ctx.h[0].topics.push(id);
      }
    }
    return new Set(ctx.sxVeilFilterAllowedIds(profileId, candidateSet));
  };
}

/**
 * In-memory BLE GATT bus capturing every single raw chunk frame for wire-level assertions.
 */
function createVirtualBleBus() {
  const hostRef = { host: null };
  const peers = new Map();
  const captured = []; // { from, to, bytes: Uint8Array }
  const pending = [];

  function sendFromHost(peerId, chunk) {
    const copy = new Uint8Array(chunk);
    captured.push({ from: "host", to: peerId, bytes: copy });
    const peer = peers.get(peerId);
    if (peer) {
      pending.push(peer.receiveChunk(copy));
    }
  }

  function sendFromPeer(peerId) {
    return (_targetId, chunk) => {
      const copy = new Uint8Array(chunk);
      captured.push({ from: peerId, to: "host", bytes: copy });
      if (hostRef.host) {
        pending.push(hostRef.host.receiveChunk(peerId, copy));
      }
    };
  }

  async function flush() {
    while (pending.length > 0) {
      const batch = pending.splice(0, pending.length);
      await Promise.all(batch);
    }
  }

  return { hostRef, peers, captured, sendFromHost, sendFromPeer, flush };
}

async function runTests() {
  let passed = 0;
  function pass(label) {
    passed++;
    console.log(`PASS [${passed}]: ${label}`);
  }

  // -------------------------------------------------------------------------
  // 1. Full 2-phone authenticated join + Sync Card verification + Acceptance Test (b)
  // -------------------------------------------------------------------------
  {
    const bus = createVirtualBleBus();
    const hostId = await Crypto.generateIdentityKeypair();
    const peerId = await Crypto.generateIdentityKeypair();

    const hostProfile = {
      id: "host-1",
      displayName: "Host Alice",
      veil: 70,
      ratings: {
        tPublic: { give: 92, receive: 85 },
        tSensitive: { give: 75, receive: 70 },
        tVeiledCanary: { give: 40, receive: 20 },
        tHardLimit: { give: -100, receive: -100 }
      },
      annotations: { tHardLimit: "limit" },
      notes: { tPublic: "Shared note ok", tVeiledCanary: "SECRET_CANARY_NOTE" },
      noteSharedFlags: { tPublic: true, tVeiledCanary: true }
    };
    const peerProfile = {
      id: "peer-1",
      displayName: "Peer Bob",
      veil: 60,
      ratings: {
        tPublic: { give: 80, receive: 90 },
        tPeerVeiled: { give: 30, receive: 10 }
      },
      annotations: {},
      notes: { tPeerVeiled: "PEER_SECRET_NOTE" },
      noteSharedFlags: { tPeerVeiled: true }
    };

    const host = new Engine.BleLiveSyncHost({
      identity: hostId,
      profile: hostProfile,
      veilFilterFn: buildRealVeilFilter(hostProfile),
      transportSend: bus.sendFromHost,
      mtu: 247,
      op: "careful-confer:cross",
      mode: "full-live"
    });
    const peer = new Engine.BleLiveSyncPeer({
      peerId: "peer-1",
      identity: peerId,
      profile: peerProfile,
      veilFilterFn: buildRealVeilFilter(peerProfile),
      transportSend: bus.sendFromPeer("peer-1"),
      mtu: 247
    });
    bus.hostRef.host = host;
    bus.peers.set("peer-1", peer);

    // Pre-register Host's optional Sync Card identity key & verify default-off + opt-in disclosure
    const optOutRec = Engine.buildOptInSyncCardIdentityRecord(hostId);
    assert.equal(optOutRec.included, false);
    assert.equal(optOutRec.record, null);
    assert.equal(optOutRec.disclosure, C.DISCLOSURES.SYNC_CARD_IDENTITY_LINKABILITY);

    const optInRec = Engine.buildOptInSyncCardIdentityRecord(hostId, { optIn: true });
    assert.equal(optInRec.included, true);
    assert.equal(optInRec.record.idPub, hostId.idPubB64);
    assert.equal(optInRec.disclosure, C.DISCLOSURES.SYNC_CARD_IDENTITY_LINKABILITY);
    peer.registerKnownSyncCard(optInRec.record.idPub, "Host Alice");

    const now = 1796590000;
    const invite = await host.startSession({ ttlSec: 180, nowSec: now });
    assert.ok(invite.encoded.startsWith("FCLIVE1:"));

    const joinRes = await peer.joinFromQr(invite.encoded, { nowSec: now + 5 });
    await bus.flush();
    assert.equal(joinRes.ok, true);
    assert.equal(joinRes.syncCardVerified, true);
    assert.equal(joinRes.helloDisclosure, C.DISCLOSURES.HELLO_IDENTITY_NOTICE);
    // Sender-only local disclosure summary includes hidden count locally
    assert.match(joinRes.localDisclosureSummary, /1 excluded by Veil/);

    // Verify SAS matches identically on both sides
    const hostPeerRecord = host.peers.get("peer-1");
    assert.ok(hostPeerRecord);
    assert.equal(hostPeerRecord.sas, joinRes.sas);
    assert.match(joinRes.sas, /^\d{3}-\d{3}$/);

    // Before mutual approval, ZERO FULL_SYNC or DELTA frames may exist
    await assert.rejects(() => peer.sendFullSync(), /zero profile bytes permitted/);

    // Both sides confirm SAS
    const hApp = await host.approvePeer("peer-1", hostPeerRecord.sas);
    const pApp = await peer.confirmJoin(joinRes.sas);
    await bus.flush();
    assert.equal(hApp.approved, true);
    assert.equal(pApp.confirmed, true);
    assert.equal(peer.state, "active");
    assert.equal(peer.receivedHostDisclosure, C.DISCLOSURES.HOST_RAM_CAREFUL_CONFER);

    await peer.sendFullSync();
    await bus.flush();

    // Check received copies contain ONLY Veil-cleared topics and NEVER canary or Veil counts
    const peerViewOfHost = peer.liveSessionCopies.get("host");
    assert.ok(peerViewOfHost.ratings.tPublic);
    assert.ok(peerViewOfHost.ratings.tSensitive);
    assert.equal(peerViewOfHost.ratings.tVeiledCanary, undefined);
    assert.equal(peerViewOfHost.ratings.tHardLimit, undefined);
    assert.equal(peerViewOfHost.sharedNotes.tVeiledCanary, undefined);

    // Acceptance Test (b): Veil exclusion count NEVER appears on wire (raw OR decrypted!)
    const peerViewJson = JSON.stringify(peerViewOfHost);
    assert.doesNotMatch(peerViewJson, /excluded|hidden|veil|tVeiledCanary|SECRET_CANARY_NOTE/i);
    const hostViewJson = JSON.stringify(host.liveSessionCopies.get("peer-1"));
    assert.doesNotMatch(hostViewJson, /excluded|hidden|veil|tPeerVeiled|PEER_SECRET_NOTE/i);
    for (const pkt of bus.captured) {
      const ascii = Buffer.from(pkt.bytes).toString("utf8");
      assert.doesNotMatch(ascii, /tVeiledCanary|SECRET_CANARY_NOTE|PEER_SECRET_NOTE|excludedCount/);
    }
    pass("Full 2-phone authenticated join + Sync Card verification + Acceptance Test (b) (Veil count never on wire)");

    // -----------------------------------------------------------------------
    // 2. Acceptance Test (a): Mid-session Veiled edit emits ZERO BLE packets
    // -----------------------------------------------------------------------
    const packetsBeforeVeiledEdit = bus.captured.length;
    const hostVeiledRes = await host.applyLocalRatingEdit("tVeiledCanary", { give: 45, receive: 25 });
    const peerVeiledRes = await peer.applyLocalRatingEdit("tPeerVeiled", { give: 35, receive: 15 });
    await bus.flush();
    assert.equal(hostVeiledRes.emittedPackets, 0);
    assert.equal(hostVeiledRes.veiled, true);
    assert.equal(peerVeiledRes.emittedPackets, 0);
    assert.equal(peerVeiledRes.veiled, true);
    assert.equal(bus.captured.length, packetsBeforeVeiledEdit, "Veiled mid-session edit must emit ZERO BLE packets");

    // Meanwhile, editing a Veil-cleared topic DOES emit an encrypted live DELTA
    const deltaRes = await host.applyLocalRatingEdit("tPublic", { give: 95, receive: 90 });
    await bus.flush();
    assert.ok(deltaRes.emittedPackets > 0);
    assert.equal(peer.liveSessionCopies.get("host").ratings.tPublic.give, 95);
    pass("Acceptance Test (a): Veiled mid-session edit emits 0 BLE packets; Veil-cleared edit streams live DELTA");

    // -----------------------------------------------------------------------
    // 3. Tightening #6: Leave clears live copies while keeping explicitly saved device copies
    // -----------------------------------------------------------------------
    assert.equal(peer.savePeerCopyToDevice("host"), true);
    const leaveRes = await peer.leaveSession();
    await bus.flush();
    assert.equal(leaveRes.left, true);
    assert.equal(peer.liveSessionCopies.size, 0, "Live session copies must be cleared on leave");
    assert.equal(peer.savedDeviceCopies.size, 1, "Explicitly saved device copies must remain");
    assert.equal(leaveRes.savedCopiesRetained, 1);
    pass("Tightening #6: leaveSession clears live copies while preserving explicitly saved device copies");
  }

  // -------------------------------------------------------------------------
  // 4. Acceptance Test (c): SAS mismatch transmits ZERO profile bytes
  // -------------------------------------------------------------------------
  {
    const bus = createVirtualBleBus();
    const hostId = await Crypto.generateIdentityKeypair();
    const peerId = await Crypto.generateIdentityKeypair();
    const hostProfile = {
      id: "h-sas",
      displayName: "Host",
      veil: 0,
      ratings: { tSecret: { give: 99, receive: 99 } },
      annotations: {},
      notes: {},
      noteSharedFlags: {}
    };
    const peerProfile = {
      id: "p-sas",
      displayName: "Peer",
      veil: 0,
      ratings: { tPeerSecret: { give: 99, receive: 99 } },
      annotations: {},
      notes: {},
      noteSharedFlags: {}
    };
    const host = new Engine.BleLiveSyncHost({
      identity: hostId,
      profile: hostProfile,
      veilFilterFn: buildRealVeilFilter(hostProfile),
      transportSend: bus.sendFromHost
    });
    const peer = new Engine.BleLiveSyncPeer({
      peerId: "p-sas",
      identity: peerId,
      profile: peerProfile,
      veilFilterFn: buildRealVeilFilter(peerProfile),
      transportSend: bus.sendFromPeer("p-sas")
    });
    bus.hostRef.host = host;
    bus.peers.set("p-sas", peer);

    const invite = await host.startSession({ nowSec: 1796591000 });
    const joinRes = await peer.joinFromQr(invite.encoded, { nowSec: 1796591001 });
    await bus.flush();

    const wrongSas = joinRes.sas === "000-000" ? "999-999" : "000-000";
    const denyRes = await peer.confirmJoin(wrongSas);
    await bus.flush();
    assert.equal(denyRes.confirmed, false);
    assert.equal(denyRes.code, "ERR_SAS_MISMATCH");
    assert.equal(denyRes.profileBytesSent, 0);
    assert.equal(peer.liveSessionCopies.size, 0);
    assert.equal(host.liveSessionCopies.size, 0);

    // Inspect frame msgTypes across ALL transmitted chunks: ZERO FULL_SYNC (0x10) or DELTA (0x11)
    for (const pkt of bus.captured) {
      const msgType = pkt.bytes[1];
      assert.notEqual(msgType, C.MSG_TYPE.FULL_SYNC, "SAS mismatch must never transmit FULL_SYNC");
      assert.notEqual(msgType, C.MSG_TYPE.DELTA, "SAS mismatch must never transmit DELTA");
    }
    await assert.rejects(() => peer.sendFullSync(), /zero profile bytes permitted/);
    pass("Acceptance Test (c): SAS mismatch aborts with 0 profile bytes transmitted");
  }

  // -------------------------------------------------------------------------
  // 5. Acceptance Test (d): Photographed expired QR & op-tampered QR rejected
  // -------------------------------------------------------------------------
  {
    const hostId = await Crypto.generateIdentityKeypair();
    const hostEph = await Crypto.generateEphemeralKeypair();
    const t0 = 1796592000;
    const invite = await Crypto.createExpiringQrInvite({
      hostIdentity: hostId,
      hostEph,
      op: "careful-confer:common",
      ttlSec: 180,
      nowSec: t0
    });

    // Valid at t0 + 100
    const okRes = await Crypto.verifyExpiringQrInvite(invite.encoded, { nowSec: t0 + 100 });
    assert.equal(okRes.ok, true);

    // Expired photographed QR at t0 + 181 -> REJECTED
    const expRes = await Crypto.verifyExpiringQrInvite(invite.encoded, { nowSec: t0 + 181 });
    assert.equal(expRes.ok, false);
    assert.equal(expRes.code, "ERR_QR_EXPIRED");

    // Closed sid -> REJECTED
    const closedRes = await Crypto.verifyExpiringQrInvite(invite.encoded, {
      nowSec: t0 + 10,
      closedSids: new Set([invite.payload.sid])
    });
    assert.equal(closedRes.ok, false);
    assert.equal(closedRes.code, "ERR_SESSION_CLOSED");

    // YoBiche Tightening #1: Tampering with `op` inside QR invalidates signature!
    const rawJson = JSON.parse(new TextDecoder().decode(Crypto.b64uDecode(invite.encoded.slice("FCLIVE1:".length))));
    rawJson.op = "full-live:all";
    const tamperedQr = "FCLIVE1:" + Crypto.b64uEncode(new TextEncoder().encode(JSON.stringify(rawJson)));
    const tamperRes = await Crypto.verifyExpiringQrInvite(tamperedQr, { nowSec: t0 + 10 });
    assert.equal(tamperRes.ok, false);
    assert.equal(tamperRes.code, "ERR_BAD_SIG");
    pass("Acceptance Test (d): Expired QR, closed sid, and op-tampered QR all rejected");
  }

  // -------------------------------------------------------------------------
  // 6. Acceptance Test (e): Scoped WITHDRAW_TOPIC reaches ONLY peers who received topic
  // -------------------------------------------------------------------------
  {
    const bus = createVirtualBleBus();
    const hostId = await Crypto.generateIdentityKeypair();
    const peerAId = await Crypto.generateIdentityKeypair();
    const peerBId = await Crypto.generateIdentityKeypair();

    const hostProfile = {
      id: "h-wd",
      displayName: "Host",
      veil: 70,
      ratings: {
        tAlwaysPublic: { give: 95, receive: 95 },
        tBorderline: { give: 75, receive: 75 }
      },
      annotations: {},
      notes: {},
      noteSharedFlags: {}
    };
    const makePeerProfile = (id) => ({
      id,
      displayName: id,
      veil: 50,
      ratings: { tAlwaysPublic: { give: 80, receive: 80 } },
      annotations: {},
      notes: {},
      noteSharedFlags: {}
    });

    const host = new Engine.BleLiveSyncHost({
      identity: hostId,
      profile: hostProfile,
      veilFilterFn: buildRealVeilFilter(hostProfile),
      transportSend: bus.sendFromHost,
      mode: "careful-confer-host-ram" // manual FULL_SYNC subset control
    });
    const peerA = new Engine.BleLiveSyncPeer({
      peerId: "peerA",
      identity: peerAId,
      profile: makePeerProfile("peerA"),
      veilFilterFn: buildRealVeilFilter(makePeerProfile("peerA")),
      transportSend: bus.sendFromPeer("peerA")
    });
    const peerB = new Engine.BleLiveSyncPeer({
      peerId: "peerB",
      identity: peerBId,
      profile: makePeerProfile("peerB"),
      veilFilterFn: buildRealVeilFilter(makePeerProfile("peerB")),
      transportSend: bus.sendFromPeer("peerB")
    });
    bus.hostRef.host = host;
    bus.peers.set("peerA", peerA);
    bus.peers.set("peerB", peerB);

    const invite = await host.startSession({ nowSec: 1796593000 });
    const jA = await peerA.joinFromQr(invite.encoded, { nowSec: 1796593001 });
    const jB = await peerB.joinFromQr(invite.encoded, { nowSec: 1796593002 });
    await bus.flush();
    await host.approvePeer("peerA", jA.sas);
    await peerA.confirmJoin(jA.sas);
    await host.approvePeer("peerB", jB.sas);
    await peerB.confirmJoin(jB.sas);
    await bus.flush();

    // Deliver BOTH tAlwaysPublic & tBorderline to Peer A, but ONLY tAlwaysPublic to Peer B
    await host.sendFullSyncToPeer("peerA", { topicSubset: new Set(["tAlwaysPublic", "tBorderline"]) });
    await host.sendFullSyncToPeer("peerB", { topicSubset: new Set(["tAlwaysPublic"]) });
    await bus.flush();
    assert.ok(peerA.liveSessionCopies.get("host").ratings.tBorderline);
    assert.equal(peerB.liveSessionCopies.get("host").ratings.tBorderline, undefined);

    const peerBEventsBefore = bus.captured.filter((p) => p.to === "peerB").length;
    const wdRes = await host.updateVeilLevel(85); // now hides tBorderline (75 < 85)
    await bus.flush();

    assert.deepEqual(wdRes.newlyHidden, ["tBorderline"]);
    assert.deepEqual(wdRes.sentMap.tBorderline, ["peerA"], "WITHDRAW_TOPIC must ONLY go to peerA");
    assert.equal(wdRes.irrevocabilityNotice, C.DISCLOSURES.WITHDRAW_IRREVOCABILITY);
    assert.equal(peerA.liveSessionCopies.get("host").ratings.tBorderline, undefined, "tBorderline removed from peerA live view");

    const peerBEventsAfter = bus.captured.filter((p) => p.to === "peerB").length;
    assert.equal(peerBEventsAfter, peerBEventsBefore, "Zero WITHDRAW_TOPIC packets may be sent to peerB who never received tBorderline");
    pass("Acceptance Test (e): Scoped WITHDRAW_TOPIC reaches ONLY peers who received topic + verbatim irrevocability copy");

    // -----------------------------------------------------------------------
    // 7. Tightening #5: Peer removal -> epoch+1 REKEY + bleToken rotation + old sid closed
    // -----------------------------------------------------------------------
    const oldInvite = host.qrInvite.encoded;
    const rekeyRes = await host.removePeerAndRekey("peerB", { nowSec: 1796593050 });
    await bus.flush();
    assert.equal(rekeyRes.newEpoch, 2);
    assert.notEqual(rekeyRes.newBleToken, rekeyRes.oldBleToken);
    assert.notEqual(rekeyRes.newSid, rekeyRes.oldSid);
    assert.deepEqual(rekeyRes.rekeyedPeers, ["peerA"]);
    assert.equal(peerA.epoch, 2);
    assert.equal(peerA.sid, rekeyRes.newSid);

    // Switch host back to full-live to send an epoch-2 delta: peerA decrypts it, peerB cannot!
    host.mode = "full-live";
    const ep2Start = bus.captured.length;
    await host.applyLocalRatingEdit("tAlwaysPublic", { give: 99, receive: 99 });
    await bus.flush();
    assert.equal(peerA.liveSessionCopies.get("host").ratings.tAlwaysPublic.give, 99);

    // Feed epoch-2 wire chunk destined for peerA directly to removed peerB -> MUST FAIL (epoch/AEAD)
    const ep2Chunks = bus.captured.slice(ep2Start).filter((p) => p.to === "peerA");
    assert.ok(ep2Chunks.length > 0);
    let peerBResult = null;
    for (const c of ep2Chunks) {
      peerBResult = await peerB.receiveChunk(c.bytes);
    }
    assert.equal(peerBResult.accepted, false);
    assert.equal(peerBResult.code, "ERR_EPOCH_MISMATCH");

    // Removed peer trying to rejoin Host using old photographed QR -> rejected with ERR_SESSION_CLOSED
    const roguePeer = new Engine.BleLiveSyncPeer({
      peerId: "rogue",
      identity: peerBId,
      profile: makePeerProfile("rogue"),
      veilFilterFn: buildRealVeilFilter(makePeerProfile("rogue")),
      transportSend: bus.sendFromPeer("rogue")
    });
    const hostRejects = [];
    const origOnEvent = host.onEvent;
    host.onEvent = (type, detail) => {
      if (type === "hello_rejected") hostRejects.push(detail.code);
      origOnEvent(type, detail);
    };
    await roguePeer.joinFromQr(oldInvite, { nowSec: 1796593060 });
    await bus.flush();
    assert.ok(hostRejects.includes("ERR_SESSION_CLOSED"), "Old photographed QR sid must be rejected after rekey");
    pass("Tightening #5: Peer removal rotates bleToken, increments epoch, rekeys remaining peers, and blocks old sid");
  }

  // -------------------------------------------------------------------------
  // 8. Tightening #2 & #3: 15-byte header + 56-bit seq + 64-slot replay window + MTU chunking
  // -------------------------------------------------------------------------
  {
    const win = new Crypto.ReplayWindow(64);
    assert.equal(win.checkAndAccept(1n), true);
    assert.equal(win.checkAndAccept(1n), false, "Duplicate seq 1 must be rejected");
    assert.equal(win.checkAndAccept(5n), true);
    assert.equal(win.checkAndAccept(3n), true, "Out-of-order within 64-slot window accepted once");
    assert.equal(win.checkAndAccept(3n), false, "Duplicate out-of-order seq 3 rejected");
    assert.equal(win.checkAndAccept(70n), true);
    assert.equal(win.checkAndAccept(2n), false, "Seq older than 64-slot window rejected");

    // Verify chunking across MTU=23 (minimal BLE), MTU=247, and MTU=517
    const payload = Crypto.randomBytes(1024);
    for (const mtu of [23, 247, 517]) {
      const seq56 = 0x00123456789abcdfn;
      const chunks = Crypto.chunkFrame({
        msgType: C.MSG_TYPE.FULL_SYNC,
        flags: C.FRAME_FLAGS.ENCRYPTED,
        epoch: 3,
        seq: seq56,
        payload,
        mtu
      });
      assert.ok(chunks.length >= (mtu === 23 ? 200 : 2));
      const reasm = new Crypto.ChunkReassembler();
      let frame = null;
      for (const ch of chunks) {
        assert.ok(ch.length <= Math.max(C.FRAME_HEADER_BYTES + 1, mtu - 3));
        frame = reasm.push(ch);
      }
      assert.ok(frame);
      assert.equal(frame.epoch, 3);
      assert.equal(frame.seq, seq56, "Full 56-bit wire seq must round-trip losslessly");
      assert.deepEqual(frame.payload, payload);
    }
    pass("Tightenings #2 & #3: 15-byte header (56-bit seq), 64-slot sliding replay window, and MTU 23/247/517 chunking");
  }

  // -------------------------------------------------------------------------
  // 9. 2-Party Real P-256 ECDH-PSI (Directional I2R/R2I, Stance Minus, 32-Bucket Padding, Commitment)
  // -------------------------------------------------------------------------
  {
    const ephA = "AAAA_EPH_INITIATOR";
    const ephB = "ZZZZ_EPH_RESPONDER";

    // Sexcapades `cross`: Dom+Dom -> 0 matches; Dom+Sub -> exact directional match!
    const dom1 = { tBondage: { give: 90, receive: 0 }, tMassage: { give: 85, receive: 80 } };
    const dom2 = { tBondage: { give: 95, receive: 0 }, tMassage: { give: 10, receive: 90 } };
    const sub1 = { tBondage: { give: 0, receive: 90 }, tMassage: { give: 80, receive: 10 }, tRed: { give: 90, receive: 90 } };

    const tDom1 = Psi.buildOperationTokens({ veilClearedRatings: dom1, op: "cross", myEphPubB64: ephA, peerEphPubB64: ephB });
    const tDom2 = Psi.buildOperationTokens({ veilClearedRatings: dom2, op: "cross", myEphPubB64: ephB, peerEphPubB64: ephA });
    const tSub1 = Psi.buildOperationTokens({
      veilClearedRatings: sub1,
      annotations: { tRed: "limit" },
      op: "cross",
      myEphPubB64: ephB,
      peerEphPubB64: ephA
    });

    // Run real P-256 ECDH-PSI: Dom1 vs Dom2 -> tBondage MUST NOT match (both give-only!), only tMassage I2R matches
    const p1 = new Psi.EcdhPsiParticipant(tDom1.tokens);
    const p2 = new Psi.EcdhPsiParticipant(tDom2.tokens);
    const c1 = await p1.prepareRound1();
    const c2 = await p2.prepareRound1();
    assert.equal(c1.bucketCount % 32, 0, "32-bucket cardinality padding mandatory");
    assert.equal(c2.bucketCount % 32, 0, "32-bucket cardinality padding mandatory");
    p1.recordPeerCommitment(c2.commitment);
    p2.recordPeerCommitment(c1.commitment);
    const m1 = p1.revealRound1Message();
    const m2 = p2.revealRound1Message();
    const r2FromP1 = await p1.processPeerRound1AndMakeRound2(m2);
    const r2FromP2 = await p2.processPeerRound1AndMakeRound2(m1);
    const interDomDom = p1.computeIntersection(r2FromP2.doubleBlindedForPeer, r2FromP1._peerDoubleSet);
    assert.deepEqual(interDomDom.matchedTopicIds, ["tMassage"], "Dom+Dom must NOT match tBondage");

    // Dom1 vs Sub1 -> tBondage (I2R) AND tMassage (R2I) match; hard limit tRed never enters PSI
    const pA = new Psi.EcdhPsiParticipant(tDom1.tokens);
    const pB = new Psi.EcdhPsiParticipant(tSub1.tokens);
    const ca = await pA.prepareRound1();
    const cb = await pB.prepareRound1();
    pA.recordPeerCommitment(cb.commitment);
    pB.recordPeerCommitment(ca.commitment);
    const ma = pA.revealRound1Message();
    const mb = pB.revealRound1Message();

    // Tampering with 1 blinded point after commitment MUST fail closed (Reveal Refinement #3)
    const tamperedMb = { commitNonce: mb.commitNonce, blinded: mb.blinded.slice() };
    tamperedMb.blinded[0] = ma.blinded[0];
    await assert.rejects(
      () => pA.processPeerRound1AndMakeRound2(tamperedMb),
      /ERR_PSI_COMMITMENT_MISMATCH/
    );

    const r2A = await pA.processPeerRound1AndMakeRound2(mb);
    const r2B = await pB.processPeerRound1AndMakeRound2(ma);
    const interDomSub = pA.computeIntersection(r2B.doubleBlindedForPeer, r2A._peerDoubleSet);
    assert.deepEqual(interDomSub.matchedTopicIds, ["tBondage", "tMassage"]);
    assert.ok(interDomSub.matchedTokens.includes("I2R|tBondage"));
    assert.ok(interDomSub.matchedTokens.includes("R2I|tMassage"));

    // Stance `minus` (productive divergence): requires opt-in AND mutual positive finite receptivity
    const stanceA = {
      tPolicyOpen: { advocacy: { left: 85, right: 0 }, receptivity: { intensity: 60, right: 50 } },
      tPolicyClosed: { advocacy: { left: 85, right: 0 }, receptivity: { intensity: -40, right: 50 } }
    };
    const stanceB = {
      tPolicyOpen: { advocacy: { left: 0, right: 80 }, receptivity: { intensity: 70, left: 60 } },
      tPolicyClosed: { advocacy: { left: 0, right: 80 }, receptivity: { intensity: 70, left: 60 } }
    };
    const sTokA = Psi.buildOperationTokens({
      veilClearedRatings: stanceA,
      op: "minus",
      isStance: true,
      minusOptIn: true,
      myEphPubB64: ephA,
      peerEphPubB64: ephB
    });
    const sTokB = Psi.buildOperationTokens({
      veilClearedRatings: stanceB,
      op: "minus",
      isStance: true,
      minusOptIn: true,
      myEphPubB64: ephB,
      peerEphPubB64: ephA
    });
    const spA = new Psi.EcdhPsiParticipant(sTokA.tokens);
    const spB = new Psi.EcdhPsiParticipant(sTokB.tokens);
    const sca = await spA.prepareRound1();
    const scb = await spB.prepareRound1();
    spA.recordPeerCommitment(scb.commitment);
    spB.recordPeerCommitment(sca.commitment);
    const sr2A = await spA.processPeerRound1AndMakeRound2(spB.revealRound1Message());
    const sr2B = await spB.processPeerRound1AndMakeRound2(spA.revealRound1Message());
    const interStance = spA.computeIntersection(sr2B.doubleBlindedForPeer, sr2A._peerDoubleSet);
    assert.deepEqual(interStance.matchedTopicIds, ["tPolicyOpen"], "Entrenched negative receptivity must block stance minus");
    pass("Real P-256 2-Party ECDH-PSI (I2R/R2I directional, stance minus receptivity gate, 32-bucket padding, commitment binding)");
  }

  // -------------------------------------------------------------------------
  // 10. Tightening #7: 3-6 Phone Careful Confer Committed-Snapshot Rounds
  // -------------------------------------------------------------------------
  {
    const bus = createVirtualBleBus();
    const hostId = await Crypto.generateIdentityKeypair();
    const hostProfile = {
      id: "h-cc",
      displayName: "Host",
      veil: 50,
      ratings: { t1: { give: 90, receive: 90 } },
      annotations: {},
      notes: {},
      noteSharedFlags: {}
    };
    const host = new Engine.BleLiveSyncHost({
      identity: hostId,
      profile: hostProfile,
      veilFilterFn: buildRealVeilFilter(hostProfile),
      transportSend: bus.sendFromHost,
      mode: "careful-confer-host-ram"
    });
    bus.hostRef.host = host;
    const invite = await host.startSession({ nowSec: 1796594000 });

    const p1 = new Engine.BleLiveSyncPeer({
      peerId: "p1",
      identity: await Crypto.generateIdentityKeypair(),
      profile: { id: "p1", displayName: "P1", veil: 50, ratings: {}, annotations: {}, notes: {}, noteSharedFlags: {} },
      veilFilterFn: () => new Set(),
      transportSend: bus.sendFromPeer("p1")
    });
    const p2 = new Engine.BleLiveSyncPeer({
      peerId: "p2",
      identity: await Crypto.generateIdentityKeypair(),
      profile: { id: "p2", displayName: "P2", veil: 50, ratings: {}, annotations: {}, notes: {}, noteSharedFlags: {} },
      veilFilterFn: () => new Set(),
      transportSend: bus.sendFromPeer("p2")
    });
    bus.peers.set("p1", p1);
    bus.peers.set("p2", p2);

    const j1 = await p1.joinFromQr(invite.encoded, { nowSec: 1796594001 });
    const j2 = await p2.joinFromQr(invite.encoded, { nowSec: 1796594002 });
    await bus.flush();
    await host.approvePeer("p1", j1.sas);
    await p1.confirmJoin(j1.sas);
    await host.approvePeer("p2", j2.sas);
    await p2.confirmJoin(j2.sas);
    await bus.flush();

    // Edits in careful-confer-host-ram mode are held locally (0 live streaming packets)
    const beforeEdit = bus.captured.length;
    const holdRes = await host.applyLocalRatingEdit("t1", { give: 85, receive: 85 });
    assert.equal(holdRes.emittedPackets, 0);
    assert.equal(holdRes.heldForNextRound, true);
    assert.equal(bus.captured.length, beforeEdit);

    // Unanimous approval enforced
    const missingPeer = host.runCommittedConferRound({ approvingPeerIds: ["p1"], nowMs: 1_000_000 });
    assert.equal(missingPeer.ok, false);
    assert.equal(missingPeer.code, "ERR_UNANIMOUS_APPROVAL_REQUIRED");

    // Round 1 succeeds with bucketed diff notice & verbatim Host-RAM disclosure
    const r1 = host.runCommittedConferRound({
      approvingPeerIds: ["p1", "p2"],
      nowMs: 1_000_000,
      changedTopicCountBySender: 2
    });
    assert.equal(r1.ok, true);
    assert.equal(r1.peerDiffNotice, "a few topics updated");
    assert.equal(r1.hostRamDisclosure, C.DISCLOSURES.HOST_RAM_CAREFUL_CONFER);

    // Rate limit rejects immediate Round 2
    const tooFast = host.runCommittedConferRound({
      approvingPeerIds: ["p1", "p2"],
      nowMs: 1_010_000
    });
    assert.equal(tooFast.ok, false);
    assert.equal(tooFast.code, "ERR_ROUND_RATE_LIMITED");

    // Advance through max rounds (6) -> Round 7 requires re-confirmation
    let t = 1_000_000;
    for (let r = 2; r <= C.MAX_ROUNDS_BEFORE_RECONFIRM; r++) {
      t += C.MIN_ROUND_INTERVAL_MS + 1000;
      const rr = host.runCommittedConferRound({ approvingPeerIds: ["p1", "p2"], nowMs: t, changedTopicCountBySender: 7 });
      assert.equal(rr.ok, true);
      assert.equal(rr.peerDiffNotice, "several topics updated");
    }
    t += C.MIN_ROUND_INTERVAL_MS + 1000;
    const needReconfirm = host.runCommittedConferRound({ approvingPeerIds: ["p1", "p2"], nowMs: t });
    assert.equal(needReconfirm.ok, false);
    assert.equal(needReconfirm.code, "ERR_MAX_ROUNDS_RECONFIRM_REQUIRED");
    const afterReconfirm = host.runCommittedConferRound({ approvingPeerIds: ["p1", "p2"], nowMs: t, reconfirmed: true });
    assert.equal(afterReconfirm.ok, true);
    pass("Tightening #7: 3-6 phone Careful Confer Committed-Snapshot Rounds (unanimous approval, rate limit, max rounds, bucketed notice)");
  }

  // -------------------------------------------------------------------------
  // 11. Stock Android Chrome Web Bluetooth Fallback + Android Shell Parity Check
  // -------------------------------------------------------------------------
  {
    // Simulate iOS Safari (no navigator.bluetooth) -> clean static QR fallback
    const safariClient = new WebBle.WebBleLiveSyncClient({ navigatorObj: {} });
    assert.equal(safariClient.canUseBle(), false);
    assert.equal(safariClient.fallbackStatus().mode, "static-qr-fallback");
    const connFallback = await safariClient.connectToHost();
    assert.equal(connFallback.ok, false);
    assert.equal(connFallback.fallback, "static-qr");

    // Verify Android Manifest & Kotlin Plugin parity with JS protocol constants
    const manifestSrc = readFileSync(
      path.join(ROOT, "ble-prototype/android-shell/android/app/src/main/AndroidManifest.xml"),
      "utf8"
    );
    const pluginSrc = readFileSync(
      path.join(ROOT, "ble-prototype/android-shell/android/app/src/main/java/io/capades/blesync/BleLiveSyncPlugin.kt"),
      "utf8"
    );
    const fgsSrc = readFileSync(
      path.join(ROOT, "ble-prototype/android-shell/android/app/src/main/java/io/capades/blesync/BleLiveSyncForegroundService.kt"),
      "utf8"
    );

    assert.match(manifestSrc, /neverForLocation/);
    assert.match(manifestSrc, /FOREGROUND_SERVICE_CONNECTED_DEVICE/);
    assert.match(manifestSrc, /android:foregroundServiceType="connectedDevice"/);
    assert.match(fgsSrc, /FOREGROUND_SERVICE_TYPE_CONNECTED_DEVICE/);

    for (const uuid of [
      C.BLE_UUIDS.SERVICE,
      C.BLE_UUIDS.CTRL_RX,
      C.BLE_UUIDS.CTRL_TX,
      C.BLE_UUIDS.DATA_RX,
      C.BLE_UUIDS.DATA_TX
    ]) {
      assert.ok(pluginSrc.includes(uuid), `BleLiveSyncPlugin.kt must match UUID ${uuid}`);
    }
    assert.match(pluginSrc, /PROPERTY_INDICATE/);
    assert.match(pluginSrc, /setIncludeDeviceName\(false\)/);
    assert.match(pluginSrc, /AndroidKeyStore/);
    pass("Web Bluetooth static-QR fallback + Android Kotlin/Manifest UUID, Indication, neverForLocation & Keystore parity");
  }

  console.log(`\nALL ${passed} BLE LIVE SYNC STAGE 1 PROTOTYPE TESTS PASSED.`);
}

runTests().catch((err) => {
  console.error("BLE STAGE 1 TEST FAILED:", err);
  process.exit(1);
});
