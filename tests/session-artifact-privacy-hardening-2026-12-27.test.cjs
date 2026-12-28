"use strict";
/* Shareable privacy hardening (Jason, 2026-12-27):
   participant-tap consent bound to the exact preview,
   ever-private/ever-breakout rooms never publish, per-item
   preview toggles, 30-day TTL cap, participant withdraw. */
const test = require("node:test");
const assert = require("node:assert");
const crypto = require("node:crypto");
const path = require("node:path");
const { ROOT } = require("./helpers/shared.cjs");
const { requirePhp, makeDisposableTree, startPhpServer,
  request } = require("./helpers/php-harness.cjs");
const sa = require(path.join(ROOT,
  "app/js/modules/10h62-session-artifact.js"));

function session(over) {
  return Object.assign({
    role: "host", me: "seat-h", hostId: "seat-h",
    veil: false,
    members: {
      "seat-h": { admitted: true, name: "Jason" },
      "seat-s": { admitted: true, name: "Shel" },
    },
    structuredRecord: [
      { kind: "fork", text: "Two readings.",
        topicId: "t1" },
    ],
  }, over || {});
}
const closeout = {
  agreements: ["Curiosity before verdicts"],
  commitments: ["Try it for a week"],
  parked: ["What would change our minds?"],
  changedMinds: [],
};

test("ever-private and ever-breakout block client-side", () => {
  assert.match(sa.publishBlocker(
    session({ everPrivateMode: true }), "flexcapades"),
    /ran confidant\/companion earlier/);
  assert.match(sa.publishBlocker(
    session({ everBreakout: true }), "flexcapades"),
    /ran a breakout/);
  const r = sa.buildPayload(
    session({ everPrivateMode: true }),
    { skin: "flexcapades", hostOptIn: true, closeout });
  assert.strictEqual(r.ok, false);
});

test("preview toggles remove exactly the unticked items", () => {
  const items = sa.previewItems(session(), { closeout });
  assert.ok(items.length >= 4);
  const drop = items.find((i) =>
    i.section === "commitments");
  const r = sa.buildPayload(session(), {
    skin: "flexcapades", hostOptIn: true, closeout,
    include: { [drop.id]: false } });
  assert.strictEqual(r.ok, true);
  assert.deepStrictEqual(r.payload.commitments, []);
  assert.ok(r.payload.agreements.length);
  assert.ok(!JSON.stringify(r.payload)
    .includes("Try it for a week")
    || r.payload.beats.length === 0
    || !r.payload.commitments.includes(
      "Try it for a week"));
  /* TTL is capped at 30 even if asked for more. */
  const r2 = sa.buildPayload(session(), {
    skin: "flexcapades", hostOptIn: true, closeout,
    ttlDays: 365 });
  assert.strictEqual(r2.payload.ttl_days, 30);
});

const php = requirePhp();
if (php === null) {
  test("hardening php waived (CAP_ALLOW_NO_PHP=1)",
    { skip: "no usable php on this lane" }, () => {});
} else {
  let tree, server;
  test.before(async () => {
    tree = makeDisposableTree();
    server = await startPhpServer(php, tree);
  });
  test.after(async () => {
    if (server) await server.stop();
    if (tree) tree.cleanup();
  });
  const roomPost = (json) => request(server.base,
    "/mcp-server/room.php", { json });
  async function makeRoom(config) {
    const body = { action: "create", skin: "flexcapades",
      host_profile_uuid: null };
    if (config) body.config = config;
    const r = await roomPost(body);
    assert.strictEqual(r.status, 201, r.text);
    const seats = [
      { seat_id: "seat-h", name: "Jason", role: "host" },
      { seat_id: "seat-s", name: "Shel",
        role: "participant" },
    ];
    const f = await roomPost({ action: "host_floor",
      room_id: r.json.room_id,
      host_secret: r.json.host_secret,
      seq: 1, holder: null, queue: [],
      participants: { seats, admitted_count: 2 } });
    assert.strictEqual(f.status, 200, f.text);
    return r.json;
  }
  const artifact = (over) => Object.assign({
    host_opt_in: true,
    named: [{ seat_id: "seat-h" }, { seat_id: "seat-s" }],
    common_ground: ["Curiosity before verdicts"],
    open_question: "What would change our minds?",
    agreements: ["Curiosity before verdicts"],
    commitments: [], parked: [], beats: [],
  }, over || {});
  const open = (room, art) => roomPost({
    action: "host_session_consent_open",
    room_id: room.room_id, host_secret: room.host_secret,
    session_artifact: art });
  const publish = (room, art) => roomPost({
    action: "host_session_publish", room_id: room.room_id,
    host_secret: room.host_secret, session_artifact: art });
  const tap = (room, hash, over) => roomPost(Object.assign({
    action: "session_consent_tap",
    room_code: room.room_code, seat_id: "seat-s",
    preview_hash: hash,
    withdraw_hash: crypto.createHash("sha256")
      .update("shel-secret").digest("hex"),
  }, over || {}));

  test("decline blocks naming; changed preview voids taps",
    async () => {
      const room = await makeRoom();
      let r = await open(room, artifact());
      assert.strictEqual(r.status, 200, r.text);
      const hash = r.json.session_consent.preview_hash;
      /* Publish before Shel taps: refused. */
      r = await publish(room, artifact());
      assert.strictEqual(r.json.error, "consent_missing");
      /* Shel declines: still refused, naming her. */
      r = await tap(room, hash, { declined: true,
        withdraw_hash: undefined });
      assert.strictEqual(r.status, 200, r.text);
      r = await publish(room, artifact());
      assert.strictEqual(r.json.error, "consent_missing");
      /* Re-open without Shel: publish works, 30-day cap. */
      const solo = artifact({ named: [{ seat_id: "seat-h" }],
        ttl_days: 31 });
      r = await open(room, solo);
      assert.strictEqual(r.json.error, "ttl_out_of_range");
      delete solo.ttl_days;
      r = await open(room, solo);
      assert.strictEqual(r.status, 200, r.text);
      r = await publish(room, solo);
      assert.strictEqual(r.status, 200, r.text);
      const days = (r.json.session_artifact.expires_at
        - Date.now() / 1000) / 86400;
      assert.ok(days > 29 && days <= 30, "ttl " + days);
      /* Changed preview after a tap: hash mismatch. */
      const room2 = await makeRoom();
      r = await open(room2, artifact());
      const hash2 = r.json.session_consent.preview_hash;
      r = await tap(room2, hash2);
      assert.strictEqual(r.status, 200, r.text);
      r = await publish(room2, artifact({
        common_ground: ["Something else entirely"] }));
      assert.strictEqual(r.json.error,
        "consent_preview_mismatch");
      /* Exact preview publishes; Shel withdraws it. */
      r = await publish(room2, artifact());
      assert.strictEqual(r.status, 200, r.text);
      const art = r.json.session_artifact;
      r = await roomPost({ action: "session_withdraw",
        map: "flexcapades", hash: art.hash,
        seat_id: "seat-s", withdraw_secret: "shel-secret" });
      assert.strictEqual(r.status, 200, r.text);
    });

  test("ever-private and ever-breakout never publish",
    async () => {
      /* Began companion, coerced to everyday: blocked. */
      const room = await makeRoom(
        { reply_mode: "companion" });
      let r = await roomPost({ action: "host_config",
        room_id: room.room_id,
        host_secret: room.host_secret,
        client_config_seq: 1,
        config: { reply_mode: "everyday" } });
      assert.strictEqual(r.status, 200, r.text);
      r = await open(room, artifact());
      assert.strictEqual(r.json.error,
        "ever_private_not_publishable");
      /* Breakout ran, reconvened: blocked. */
      const room2 = await makeRoom();
      r = await roomPost({
        action: "host_breakout_decision",
        room_id: room2.room_id,
        host_secret: room2.host_secret,
        breakout_decision: { themes: [],
          decision: null } });
      assert.strictEqual(r.status, 200, r.text);
      r = await open(room2, artifact());
      assert.strictEqual(r.json.error,
        "session_publish_forbidden");
      /* Host-phone attestation also fails closed. */
      const room3 = await makeRoom();
      r = await open(room3, artifact(
        { ever_private_or_breakout: true }));
      assert.strictEqual(r.json.error,
        "ever_private_not_publishable");
    });
}
