"use strict";
/* Shareable session artifact (Jason, 2026-12-27): hosted page
   under the map's subdirectory with a hashed filename,
   playback beats, common ground, open question. Explicit
   host opt-in + per-named-participant consent flags,
   fail-closed; Veiled/private/confidant/companion/adult-map
   never publish; unnamed people aggregate only; revoke and
   expiry delete the bytes. JS payload builder unit-tested
   here; PHP executed for real through the disposable-tree
   harness (php absence fails unless CAP_ALLOW_NO_PHP=1). */
const test = require("node:test");
const assert = require("node:assert");
const fs = require("node:fs");
const path = require("node:path");
const { ROOT } = require("./helpers/shared.cjs");
const { requirePhp, makeDisposableTree, startPhpServer,
  request } = require("./helpers/php-harness.cjs");
const sa = require(path.join(ROOT,
  "app/js/modules/10h62-session-artifact.js"));

const read = (p) => fs.readFileSync(path.join(ROOT, p), "utf8");

function session(over) {
  return Object.assign({
    role: "host", me: "seat-h", hostId: "seat-h", veil: false,
    members: {
      "seat-h": { admitted: true, name: "Jason" },
      "seat-s": { admitted: true, name: "Shel" },
      "seat-v": { admitted: true, name: "Veiled One",
        veil: true },
      "seat-c": { admitted: true, name: "Console",
        consoleOnly: true },
      "seat-p": { admitted: false, name: "Pending" },
    },
    structuredRecord: [
      { kind: "fork", text: "Two readings of the same line.",
        topicId: "t1" },
      { kind: "commitment", text: "Try it for a week.",
        topicId: "t1" },
    ],
  }, over || {});
}
const closeout = {
  agreements: ["Curiosity before verdicts"],
  commitments: ["Try it for a week"],
  parked: ["What would change our minds?"],
  changedMinds: ["moved: secret words"],
};

test("candidates exclude veiled, console-only, pending", () => {
  const c = sa.namedCandidates(session());
  assert.deepStrictEqual(c.map((x) => x.seatId),
    ["seat-h", "seat-s"]);
  assert.strictEqual(c[0].isHost, true);
});

test("publish requires host opt-in; naming only asks", () => {
  let r = sa.buildPayload(session(), { skin: "flexcapades",
    closeout });
  assert.strictEqual(r.ok, false);
  assert.match(r.error, /opt-in/);
  /* Naming carries no consent flag: consent is each
     person's own tap, enforced server-side. */
  r = sa.buildPayload(session(), { skin: "flexcapades",
    hostOptIn: true, closeout });
  assert.strictEqual(r.ok, true);
  assert.deepStrictEqual(r.payload.named,
    [{ seat_id: "seat-h" }, { seat_id: "seat-s" }]);
  assert.strictEqual(r.payload.ttl_days, 30);
});

test("veiled seat can never be named; blockers hold", () => {
  const r = sa.buildPayload(session(), {
    skin: "flexcapades", hostOptIn: true,
    namedIds: ["seat-h", "seat-v"], closeout });
  assert.strictEqual(r.ok, false);
  assert.match(sa.publishBlocker(session(),
    "sexcapades"), /adult map/);
  assert.match(sa.publishBlocker(
    session({ replyMode: "confidant" }), "flexcapades"),
    /never publish/);
  assert.match(sa.publishBlocker(
    session({ role: "guest" }), "flexcapades"), /Only the host/);
});

test("payload is allowlist-only; beats play back", () => {
  const r = sa.buildPayload(session(), {
    skin: "flexcapades", hostOptIn: true,
    closeout });
  assert.strictEqual(r.ok, true);
  assert.deepStrictEqual(Object.keys(r.payload).sort(),
    ["agreements", "beats", "commitments", "common_ground",
     "host_opt_in", "named", "open_question", "parked",
     "ttl_days"]);
  assert.strictEqual(r.payload.open_question,
    "What would change our minds?");
  assert.strictEqual(r.payload.beats.length, 2);
  assert.ok(!JSON.stringify(r.payload)
    .includes("secret words"));
  assert.ok(!JSON.stringify(r.payload).includes("Veiled"));
});

test("wiring pins: route, dispatch, bundle, UI", () => {
  const ht = read("site-tree/public_html/.htaccess");
  assert.match(ht, /\(\[a-z\]\+capades\)\/sessions\/\(\[0-9a-f\]\{32\}\)\\\.html\$/m);
  assert.ok(ht.includes(
    "/mcp-server/session-page.php?map=$1&hash=$2"));
  const host = read(
    "site-tree/public_html/mcp-server/lib-rooms-host.php");
  assert.ok(host.includes("'host_session_publish'"));
  assert.ok(host.includes("'host_session_revoke'"));
  assert.ok(read("site-tree/public_html/mcp-server/lib.php")
    .includes("session-artifact.php"));
  const bundle = read("app/data/build-bundle.py");
  assert.strictEqual(
    bundle.split('"10h62-session-artifact.js"').length - 1, 2);
  const conv = read("app/js/modules/10j-convergence.js");
  assert.ok(conv.includes("data-conv-session-publish"));
  assert.ok(conv.includes("data-conv-session-ask"));
  assert.ok(conv.includes("data-conv-session-item"));
  assert.ok(conv.includes("data-conv-session-consent-tap"));
  assert.ok(conv.includes("data-conv-session-withdraw"));
  assert.ok(conv.includes("anyone with the link can read"));
  const php = read(
    "site-tree/public_html/mcp-server/session-artifact.php");
  assert.ok(php.includes("capades-data/sessions"));
  assert.ok(php.includes("random_bytes(16)"));
  assert.ok(php.includes("consent_missing"));
  assert.ok(php.includes("adult_map_not_publishable"));
  assert.ok(php.includes("private_mode_not_publishable"));
});

const php = requirePhp();
if (php === null) {
  test("session artifact php waived (CAP_ALLOW_NO_PHP=1)",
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

  async function makeRoom(skin, config) {
    const body = { action: "create", skin,
      host_profile_uuid: null };
    if (config) body.config = config;
    if (skin === "sexcapades") {
      body.age_gate_attested_18_plus = true;
    }
    const r = await roomPost(body);
    assert.strictEqual(r.status, 201, r.text);
    return r.json;
  }
  async function reportSeats(room) {
    const seats = [
      { seat_id: "seat-h", name: "Jason", role: "host" },
      { seat_id: "seat-s", name: "Shel", role: "participant" },
      { seat_id: "seat-a", name: "A", role: "participant" },
      { seat_id: "seat-b", name: "B", role: "participant" },
      { seat_id: "seat-c", name: "C", role: "participant" },
      { seat_id: "seat-d", name: "D", role: "participant" },
      { seat_id: "seat-v", name: "a participant",
        anonymous: true, role: "participant" },
      { seat_id: "seat-x", name: "Console",
        console_only: true, role: "participant" },
    ];
    const r = await roomPost({ action: "host_floor",
      room_id: room.room_id, host_secret: room.host_secret,
      seq: 1, holder: null, queue: [],
      participants: { seats, veiled_count: 1,
        admitted_count: 8 } });
    assert.strictEqual(r.status, 200, r.text);
  }
  const artifact = (over) => Object.assign({
    host_opt_in: true,
    named: [{ seat_id: "seat-h" }, { seat_id: "seat-s" }],
    common_ground: ["Curiosity before verdicts"],
    open_question: "What would change our minds?",
    agreements: ["Curiosity before verdicts"],
    commitments: ["Try it for a week"],
    parked: ["What would change our minds?"],
    beats: [
      { title: "A fork in the road",
        text: "Two readings <script>alert(1)</script>",
        topic: "t1" },
      { title: "A commitment", text: "Try it for a week." },
    ],
  }, over || {});
  const publish = (room, art) => roomPost({
    action: "host_session_publish", room_id: room.room_id,
    host_secret: room.host_secret, session_artifact: art });

  test("publish, serve, republish, revoke end to end",
    async () => {
      const room = await makeRoom("flexcapades");
      /* Fail closed before seats are reported. */
      let r = await publish(room, artifact());
      assert.strictEqual(r.status, 409, r.text);
      assert.strictEqual(r.json.error, "seats_not_reported");
      await reportSeats(room);

      r = await publish(room, artifact({ host_opt_in: false }));
      assert.strictEqual(r.json.error, "host_opt_in_required");
      /* Host payload alone cannot publish: no ledger. */
      r = await publish(room, artifact());
      assert.strictEqual(r.json.error,
        "consent_preview_mismatch");
      r = await publish(room, artifact({ named: [
        { seat_id: "seat-h" }, { seat_id: "seat-v" }] }));
      assert.strictEqual(r.json.error,
        "named_seat_not_nameable");
      r = await publish(room, artifact({
        transcript: "everything said" }));
      assert.strictEqual(r.json.error, "forbidden_field");

      const consentFor = async (art2) => {
        const open = await roomPost({
          action: "host_session_consent_open",
          room_id: room.room_id,
          host_secret: room.host_secret,
          session_artifact: art2 });
        assert.strictEqual(open.status, 200, open.text);
        const hash = open.json.session_consent.preview_hash;
        const crypto = require("node:crypto");
        const secret = "shel-withdraw-secret";
        const tap = await roomPost({
          action: "session_consent_tap",
          room_code: room.room_code, seat_id: "seat-s",
          preview_hash: hash,
          withdraw_hash: crypto.createHash("sha256")
            .update(secret).digest("hex") });
        assert.strictEqual(tap.status, 200, tap.text);
        return secret;
      };
      const shelSecret = await consentFor(artifact());
      r = await publish(room, artifact());
      assert.strictEqual(r.status, 200, r.text);
      const art = r.json.session_artifact;
      assert.match(art.url, new RegExp(
        "^https://capades\\.io/flexcapades/sessions/"
        + "[0-9a-f]{32}\\.html$"));
      assert.strictEqual(art.others_count, 4);
      assert.deepStrictEqual(art.named, ["Jason", "Shel"]);
      assert.ok(art.revoke_token);

      const page = await request(server.base,
        "/mcp-server/session-page.php?map=flexcapades&hash="
        + art.hash);
      assert.strictEqual(page.status, 200);
      assert.match(page.headers.get("x-robots-tag") || "",
        /noindex/);
      assert.ok(page.text.includes("Jason, Shel"));
      assert.ok(page.text.includes("4 others in aggregate"));
      assert.ok(page.text.includes("⊙ Common ground"));
      assert.ok(page.text.includes(
        "What would change our minds?"));
      assert.ok(page.text.includes("Beat 1 of 2"));
      assert.ok(!page.text.includes("<script>alert(1)"));
      assert.ok(page.text.includes("&lt;script&gt;"));
      /* Bytes live outside the docroot. */
      assert.ok(fs.existsSync(path.join(
        tree.canonicalDataDir, "sessions", "flexcapades",
        art.hash + ".html")));

      /* Republish needs a fresh consent round. */
      await consentFor(artifact());
      const r2 = await publish(room, artifact());
      const art2 = r2.json.session_artifact;
      assert.notStrictEqual(art2.hash, art.hash);
      const old = await request(server.base,
        "/mcp-server/session-page.php?map=flexcapades&hash="
        + art.hash);
      assert.strictEqual(old.status, 404);

      /* Participant withdraw: wrong secret fails, hers works. */
      let wd = await roomPost({ action: "session_withdraw",
        map: "flexcapades", hash: art2.hash,
        seat_id: "seat-s", withdraw_secret: "nope" });
      assert.strictEqual(wd.status, 404);
      wd = await roomPost({ action: "session_withdraw",
        map: "flexcapades", hash: art2.hash,
        seat_id: "seat-s", withdraw_secret: shelSecret });
      assert.strictEqual(wd.status, 200, wd.text);
      const wdGone = await request(server.base,
        "/mcp-server/session-page.php?map=flexcapades&hash="
        + art2.hash);
      assert.strictEqual(wdGone.status, 404);
      /* Wrong token cannot revoke; right token can. */
      let rv = await request(server.base,
        "/mcp-server/session-page.php", { json: {
          action: "revoke", map: "flexcapades",
          hash: art2.hash, revoke_token: "nope" } });
      assert.strictEqual(rv.status, 404);
      await consentFor(artifact());
      const r3 = await publish(room, artifact());
      const art3 = r3.json.session_artifact;
      rv = await request(server.base,
        "/mcp-server/session-page.php", { json: {
          action: "revoke", map: "flexcapades",
          hash: art3.hash,
          revoke_token: art3.revoke_token } });
      assert.strictEqual(rv.status, 200, rv.text);
      const gone = await request(server.base,
        "/mcp-server/session-page.php?map=flexcapades&hash="
        + art3.hash);
      assert.strictEqual(gone.status, 404);
    });

  test("adult map and confidant rooms never publish",
    async () => {
      const sex = await makeRoom("sexcapades");
      await reportSeats(sex);
      let r = await publish(sex, artifact());
      assert.strictEqual(r.json.error,
        "adult_map_not_publishable");
      const conf = await makeRoom("responsacapades",
        { reply_mode: "confidant" });
      await reportSeats(conf);
      r = await publish(conf, artifact());
      assert.strictEqual(r.json.error,
        "ever_private_not_publishable");
    });
}
