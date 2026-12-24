// Explicit Host / checked Co-host assignment (Jason, 2026-12-18):
// order Host first, co-hosts next; MCP host_assignment typed,
// host-session only, Allow-gated; no profile leak.
const test = require("node:test");
const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
const ROOM = readFileSync("app/js/modules/10h-sentinel-room.js", "utf8")
  + readFileSync("app/js/modules/10h44-sentinel-host-assignment.js", "utf8")
  + (readFileSync("app/js/modules/10h46a-sentinel-own-profile.js", "utf8") + readFileSync("app/js/modules/10h46b-sentinel-preregistration.js", "utf8") + readFileSync("app/js/modules/10h46-sentinel-own-profile-prereg.js", "utf8"))
  + readFileSync("app/js/modules/10h48-sentinel-start-lookup-join.js", "utf8")
  + readFileSync("app/js/modules/10h49-sentinel-focus-advance.js", "utf8")
  + readFileSync("app/js/modules/10h20-sentinel-members-render.js", "utf8")
  + readFileSync("app/js/modules/10h36-sentinel-config.js", "utf8")
  + readFileSync("app/js/modules/10h38-sentinel-session.js", "utf8")
  + readFileSync("app/js/modules/10h52-sentinel-floor-actions.js", "utf8")
  + readFileSync("app/js/modules/10h33-sentinel-whisper-tabletop.js", "utf8");
const STAGER = (readFileSync("app/js/modules/10g0-cast-builder-group-builder.js", "utf8") + readFileSync("app/js/modules/10g-cast-builder-evaluate.js", "utf8"));
/* Phase 2 slice D: lib.php seams (oauth/rooms/ratings) read as one. */
const LIB = readFileSync("site-tree/public_html/mcp-server/lib.php", "utf8")
    + "\n" + readFileSync("site-tree/public_html/mcp-server/lib-oauth.php", "utf8")
    + "\n" + readFileSync("site-tree/public_html/mcp-server/lib-rooms.php", "utf8")
    + "\n" + readFileSync("site-tree/public_html/mcp-server/lib-rooms-setup.php", "utf8")
    + "\n" + readFileSync("site-tree/public_html/mcp-server/lib-rooms-sync.php", "utf8")
    + "\n" + readFileSync("site-tree/public_html/mcp-server/lib-rooms-host.php", "utf8")
    + "\n" + readFileSync("site-tree/public_html/mcp-server/lib-ratings.php", "utf8");
/* Phase 2 slice A: endpoint source = mcp.php + tool-schema.php + tool-registry.php. */
const MCP = readFileSync("site-tree/public_html/mcp-server/mcp.php", "utf8")
  + "\n" + readFileSync("site-tree/public_html/mcp-server/mcp-helpers-lib.php", "utf8")
  + "\n" + readFileSync("site-tree/public_html/mcp-server/mcp-room-tools-lib.php", "utf8")
  + "\n" + readFileSync("site-tree/public_html/mcp-server/mcp-record-tools-lib.php", "utf8")
  + readFileSync("site-tree/public_html/mcp-server/tool-schema.php", "utf8")
  + readFileSync("site-tree/public_html/mcp-server/tool-registry.php", "utf8")
const RELAY = readFileSync("site-tree/public_html/hosted/api/relay.php", "utf8");

test("Stager explicit Host radio + Co-host checkmarks", () => {
  assert.ok(STAGER.includes('data-group-host-profile'));
  assert.ok(STAGER.includes('type="radio" name="sx-group-host"'));
  assert.ok(STAGER.includes('data-group-cohost-profile'));
  assert.ok(STAGER.includes("Host selected:"));
  assert.ok(STAGER.includes("setCohostPreselect"));
  assert.ok(STAGER.includes("setCohostByProfileUuid"));
});

test("order host, cohosts, rest; successor cohost first", () => {
  assert.ok(ROOM.includes("function orderedMemberIds"));
  assert.ok(ROOM.includes("cohosts[0] || trusted[0]"));
  assert.ok(ROOM.includes("Co-host ✓"));
  assert.ok(ROOM.includes('data-room-cohost="'));
});

test("cohost authority bounded, sealed intent to host", () => {
  assert.ok(RELAY.includes("'cohost'"));
  assert.ok(ROOM.includes('s.post("cohost", msg, s.hostId, k)'));
  assert.ok(ROOM.includes('"cohost": function (env, msg)'));
  assert.ok(ROOM.includes("!isCohost(this, env.from)"));
  for (const a of ['"advance"', '"focus_topic"', '"admit"', '"facilitator_mode"']) {
    assert.ok(ROOM.includes("msg.action === " + a), a);
  }
  // No assignment/allow/remove action in cohost intent handler.
  const seg = ROOM.slice(ROOM.indexOf('"cohost": function (env, msg)'), ROOM.indexOf('"whisper": function (env, msg)'));
  assert.ok(!seg.includes("setHostAssignment") && !seg.includes("allowPendingConfig")
    && !seg.includes("rejectMember"));
});

test("MCP host_assignment typed, Allow-gated, seat IDs only", () => {
  assert.ok(LIB.includes("'host_assignment'"));
  assert.ok(LIB.includes("function cap_sanitize_room_config"));
  assert.ok(LIB.includes("host_assignment.cohost_seat_ids"));
  assert.ok(LIB.includes("if (array_key_exists('host_assignment', $config)) return true;"));
  assert.ok(MCP.includes("'host_assignment' => ['type' => 'object'"));
  assert.ok(MCP.includes("room_status.participants.seats"));
  assert.ok(ROOM.includes('"host_assignment"'));
  assert.ok(ROOM.includes('if ("host_assignment" in config) return true;'));
  assert.ok(ROOM.includes('"host-seat-mismatch"'));
  assert.ok(ROOM.includes('"unknown-seat"'));
});

test("participants seats carry role, no profile UUID", () => {
  const seg = ROOM.slice(ROOM.indexOf("function buildParticipantsSnapshot"),
    ROOM.indexOf("function forwardFloorToMcp"));
  assert.ok(seg.includes("seats:"));
  assert.ok(seg.includes('role: id === assignment.hostSeatId ? "host"'));
  assert.ok(!seg.includes("profileUuid:"));
  assert.ok(seg.includes('name: m.veil ? "a participant"'));
});

test("private word includes cohost authority and reply", () => {
  assert.ok(ROOM.includes("isCohost(this, env.from)"));
  assert.ok(ROOM.includes("s.role === \"host\" || isCohost(s)"));
});

test("behavior: order, config validation, Allow, succession, snapshot", async () => {
  const room = require("../app/js/modules/10h-sentinel-room.js");
  const host = new room.Session("host");
  host.me = "host-seat"; host.hostId = "host-seat"; host.name = "Host";
  host.info = { distribution: "host", skin: "questcapades" };
  host.agenda = room.normalizeAgenda({ skin: "questcapades", source: "test",
    steps: [{ start: 0, end: 60, activity: "One", note: "", topicIds: ["xqu0076"] }],
    topicIds: ["xqu0076"] }, [{ id: "xqu0076", label: "Mortality" }]);
  host.questions = room.agendaQuestions(host.agenda);
  const mk = (id, name, veil) => { const m = host.member(id); m.name = name; m.admitted = true; m.veil = !!veil; m.profileUuid = "uuid-" + id; return m; };
  mk("host-seat", "Host"); mk("guest-ada", "Ada"); mk("guest-bo", "Bo", true); mk("guest-cy", "Cy");
  const posts = [];
  host.post = async (kind, msg) => { posts.push([kind, msg]); return { ok: true }; };
  const prevSession = room._ui.session, prevCtx = room._ui.promptContext;
  room._ui.session = host; room._ui.promptContext = {};
  try {
    let res = await room.setHostAssignment(["guest-bo", "guest-ada", "guest-nope", "host-seat"]);
    assert.equal(res.ok, true);
    assert.deepEqual(room.orderedMemberIds(host),
      ["host-seat", "guest-bo", "guest-ada", "guest-cy"]);
    assert.equal(room.isCohost(host, "guest-ada"), true);
    assert.equal(room.successorCandidate(host, "host-seat"), "guest-bo",
      "first checked co-host inherits, even Veiled");
    assert.deepEqual(room.currentRoomConfig().host_assignment,
      { host_seat_id: "host-seat", cohost_seat_ids: ["guest-bo", "guest-ada"] });
    // MCP-proposed assignment waits Allow; invalid seats/host fail closed.
    assert.equal(room.configNeedsAllow({ host_assignment: { cohost_seat_ids: ["guest-cy"] } }), true);
    assert.equal(room.normalizeRoomConfig({ host_assignment: { profile_uuid: "x" } }), null);
    res = await room.applyRoomConfig({ host_assignment: { host_seat_id: "guest-ada", cohost_seat_ids: [] } });
    assert.equal(res.ok, false); assert.equal(res.error, "host-seat-mismatch");
    res = await room.applyRoomConfig({ host_assignment: { cohost_seat_ids: ["guest-nope"] } });
    assert.equal(res.ok, false); assert.equal(res.error, "unknown-seat");
    assert.deepEqual(room.hostAssignmentOf(host).cohostSeatIds, ["guest-bo", "guest-ada"],
      "failed assignment changes nothing");
    res = await room.applyRoomConfig({ host_assignment: { host_seat_id: "host-seat", cohost_seat_ids: ["guest-cy"] } });
    assert.equal(res.ok, true);
    assert.deepEqual(room.orderedMemberIds(host),
      ["host-seat", "guest-cy", "guest-ada", "guest-bo"]);
    const snap = room.buildParticipantsSnapshot(host);
    assert.deepEqual(snap.seats.map(x => [x.seat_id, x.role, x.name]), [
      ["host-seat", "host", "Host"], ["guest-cy", "cohost", "Cy"],
      ["guest-ada", "participant", "Ada"], ["guest-bo", "participant", "a participant"]]);
    assert.ok(!JSON.stringify(snap).includes("uuid-"), "no profile UUID leak");
    // Cohost intent: non-cohost dropped, cohost admit applied by host.
    const waiting = host.member("guest-wait"); waiting.name = "Wait"; waiting.admitted = false;
    host.apply({ kind: "cohost", from: "guest-ada", to: "host-seat" },
      { action: "admit", who: "guest-wait" });
    assert.equal(waiting.admitted, false, "non-cohost intent dropped");
    host.apply({ kind: "cohost", from: "guest-cy", to: "host-seat" },
      { action: "admit", who: "guest-wait" });
    assert.equal(waiting.admitted, true, "checked co-host admit applied");
    // Departure: cohost inherits, remaining cohosts stay, host-only scrubbed by existing path.
    await room.setHostAssignment(["guest-cy", "guest-ada"]);
    const guest = new room.Session("client");
    guest.me = "guest-cy"; guest.hostId = "host-seat"; guest.name = "Cy"; guest.admitted = true;
    guest.info = { distribution: "host", hostAssignment: room.hostAssignmentOf(host) };
    guest.hostAssignment = room.hostAssignmentOf(host);
    for (const id of ["host-seat", "guest-cy", "guest-ada"]) {
      const m = guest.member(id); m.name = id; m.admitted = true;
    }
    const successor = room.handleHostDeparture(guest, "host-seat", "guest-cy");
    assert.equal(successor, "guest-cy");
    assert.equal(guest.role, "host");
    assert.deepEqual(room.hostAssignmentOf(guest),
      { hostSeatId: "guest-cy", cohostSeatIds: ["guest-ada"], seq: room.hostAssignmentOf(guest).seq });
  } finally {
    room._ui.session = prevSession; room._ui.promptContext = prevCtx;
  }
});
