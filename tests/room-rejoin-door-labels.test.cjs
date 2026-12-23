"use strict";
const assert = require("node:assert");
const { roomSource } = require("./helpers/family-source.cjs");
const fs = require("node:fs");
const room = require("../app/js/modules/10h-sentinel-room.js");

(async () => {
  const agenda = room.normalizeAgenda({
    skin: "questcapades",
    source: "Setter timed plan",
    steps: [{ start: 0, end: 600, activity: "Opening", note: "", topicIds: ["xqu0001"] }],
    topicIds: ["xqu0001", "xqu0076"],
  }, [
    { id: "xqu0001", label: "Your seat" },
    { id: "xqu0076", label: "Character Mortality" },
  ]);

  // A phone that leaves/closes and rejoins on its persisted seat can
  // reach the host before the host has processed the bye. The host
  // still has that seat admitted, but the fresh phone session has no
  // agenda/questions/focus. Rejoin must therefore resend the full
  // admitted room state, not admit+roster alone.
  const host = new room.Session("host");
  host.code = "K7QX";
  host.hostId = host.me;
  host.name = "Jason";
  host.agenda = agenda;
  host.questions = room.agendaQuestions(agenda);
  host.focus = { topicId: "xqu0076", stepIndex: 1, seq: 7, source: "host" };
  host.focusSeq = 7;
  host.info = {
    approval: false,
    distribution: "host",
    skin: "questcapades",
    hostName: "Jason",
    agenda,
    questions: host.questions,
    focus: host.focus,
  };
  const hostSelf = host.member(host.me);
  hostSelf.name = "Jason";
  hostSelf.admitted = true;
  hostSelf.consoleOnly = true;
  const phoneSeat = "guest-phone1";
  const priorPhone = host.member(phoneSeat);
  priorPhone.name = "Jason";
  priorPhone.admitted = true;
  priorPhone._joinedOnce = true;
  priorPhone.profileUuid = "11111111-1111-4111-8111-111111111111";

  const posts = [];
  host.post = async (kind, payload, to) => {
    posts.push({ kind, payload, to: to || null });
    return { ok: true };
  };
  host.apply(
    { kind: "join", from: phoneSeat },
    { name: "Jason", profileUuid: priorPhone.profileUuid, consoleOnly: false }
  );
  await new Promise((resolve) => setImmediate(resolve));
  await new Promise((resolve) => setImmediate(resolve));

  assert.strictEqual(posts[0].kind, "admit",
    "admitted-seat rejoin starts with addressed admit");
  const infoPost = posts.find((p) => p.kind === "info");
  assert.ok(infoPost, "admitted-seat rejoin resends full info/focus");
  assert.ok(posts.some((p) => p.kind === "roster"),
    "admitted-seat rejoin resends roster");
  assert.strictEqual(posts[0].to, phoneSeat, "admit is addressed to the rejoining seat");
  assert.strictEqual(infoPost.payload.focus.topicId, "xqu0076",
    "rejoin info carries the current widget topic");
  assert.deepStrictEqual(infoPost.payload.agenda.topicIds, ["xqu0001", "xqu0076"]);

  // The fresh phone applies that sequence and lands admitted on the
  // current widget topic. This is the room-broadcast layer; a stale
  // MCP connector cannot be blamed once host focus exists.
  const phone = new room.Session("client");
  phone.code = "K7QX";
  phone.me = phoneSeat;
  phone.hostId = host.me;
  phone.member(phone.me)._joinedOnce = true;
  for (const post of posts) {
    phone.apply({ kind: post.kind, from: host.me, to: post.to }, post.payload);
  }
  assert.strictEqual(phone.admitted, true, "rejoined phone is admitted");
  assert.strictEqual(phone.focus.topicId, "xqu0076", "rejoined phone receives current widget");
  assert.deepStrictEqual(phone.questions.map((q) => q.id), ["xqu0001", "xqu0076"]);

  // Door heartbeat behavior: first poll posts, immediate next poll
  // does not, and after the interval it posts again.
  const doorPosts = [];
  host.key = {};
  host.post = async (kind, payload, to) => {
    doorPosts.push({ kind, payload, to: to || null });
    return { ok: true };
  };
  host._lastDoorPostAt = 0;
  await room.maybePostDoorHeartbeat(host, 100000);
  assert.strictEqual(doorPosts.length, 1, "open host posts missing door");
  assert.strictEqual(doorPosts[0].kind, "door");
  assert.strictEqual(doorPosts[0].to, null, "heartbeat door is broadcast");
  assert.strictEqual(doorPosts[0].payload.door, true);
  assert.ok(!("agenda" in doorPosts[0].payload), "door heartbeat carries no agenda");
  assert.ok(!("focus" in doorPosts[0].payload), "door heartbeat carries no focus");
  host._lastDoorPostAt = 100000;
  await room.maybePostDoorHeartbeat(host, 100000 + room.DOOR_HEARTBEAT_MS - 1);
  assert.strictEqual(doorPosts.length, 1, "heartbeat is throttled");
  await room.maybePostDoorHeartbeat(host, 100000 + room.DOOR_HEARTBEAT_MS);
  assert.strictEqual(doorPosts.length, 2, "heartbeat reposts after interval");

  // Door self-healing: an open host periodically reposts broadcast
  // door state, lookup asks the relay for the latest door rather
  // than the oldest 200, retries briefly, and distinguishes a room
  // whose host has not posted a door from a wrong code.
  const roomSrc = roomSource();
  const relaySrc = fs.readFileSync("site-tree/public_html/hosted/api/relay.php", "utf8");
  assert.match(roomSrc, /DOOR_HEARTBEAT_MS\s*=\s*30000/);
  assert.match(roomSrc, /maybePostDoorHeartbeat\(this\)/,
    "host polling drives the door heartbeat");
  assert.match(roomSrc, /door_latest:\s*true/,
    "lookup requests the latest broadcast door");
  assert.match(roomSrc, /host has not posted the door yet/,
    "lookup error distinguishes missing door from wrong code");
  assert.doesNotMatch(roomSrc, /That room has no host yet — check the code\./);
  assert.match(relaySrc, /door_latest/,
    "relay supports latest-door lookup");
  assert.match(relaySrc, /ORDER BY id DESC LIMIT 1/,
    "latest-door lookup returns the newest broadcast door");
  assert.match(relaySrc, /door_missing/,
    "relay distinguishes an existing room with no broadcast door");

  // Readable radial text: chips/badges must flip on the left half,
  // gen2/gen3 reverse-path choice must follow the actual spoke
  // direction, and icons remain translate-only/upright.
  const spokeSrc = fs.readFileSync("app/js/modules/02f-spoke-geometry.js", "utf8");
  const settleSrc = fs.readFileSync("app/js/modules/03e2-settle-engine.js", "utf8");
  const paintSrc = (fs.readFileSync("app/js/modules/03e4b-paint-generator-tapers-markup-build.js", "utf8") + fs.readFileSync("app/js/modules/03e4c-paint-generator-splice-settle-stacks.js", "utf8"));
  const rendererSrc = fs.readFileSync("app/js/modules/03e0-map-renderers.js", "utf8");
  assert.match(spokeSrc, /rawI > 90 \? rawI - 180 : rawI < -90 \? rawI \+ 180 : rawI/,
    "group-match chip angle is normalized readable");
  assert.match(spokeSrc, /rawRot > 90 \? rawRot - 180 : rawRot < -90 \? rawRot \+ 180 : rawRot/,
    "map readout chip angle is normalized readable");
  assert.match(spokeSrc, /map-readout-chip[^`]*data-base-cx=/,
    "readout chip carries settle base position");
  assert.match(settleSrc, /a\.x < 0 \? \(rawR > 0 \? rawR - 180 : rawR \+ 180\) : rawR/,
    "hidden-count badge flips on the left half");
  assert.match(paintSrc, /const P = Za\.topicLabelOffset\(y\.routedLength, y\.labelOffset, t\.cloudIndex\), L = y\.ux < 0/,
    "gen2 label reversal follows actual spoke direction");
  assert.match(paintSrc, /h = p\.ux < 0/,
    "gen3 label reversal follows actual spoke direction");
  assert.doesNotMatch(rendererSrc, /renderIcon[\s\S]{0,4000}rotate\(/,
    "topic/branch icons are not rotated");
})();
