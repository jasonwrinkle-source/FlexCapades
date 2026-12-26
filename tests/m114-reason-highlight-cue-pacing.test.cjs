/* m114 (2026-12-26): highlight_reasons seq 3 (add discussed) and
   seq 4 (replace discussed) never confirmed; no visible highlights
   or automatic Reasons list on replay; five cues batched before
   speaking. Simulated host + participant:
   - host poll applies seq3+seq4, broadcasts, acks approve;
   - participant receives reasons envelope, running list renders;
   - replay/late-join info carries the topicId->highlight MAP and
     the participant still gets highlights + list (the replay bug);
   - broadcast failure retries once, then acks a distinct slug;
   - batched cues are paced, not flashed in one tick;
   - server acked_seq/reason_sync contract pinned statically. */
"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const room = require("../app/js/modules/10h-sentinel-room.js");

const HOST_UUID = "123e4567-e89b-12d3-a456-426614174000";
global.window = {
  SX: { SX_ACTIVE_SKIN: "questcapades",
    State: { getSampleFlags: () => ({}) } },
  FlexcapadesStore: {
    getActiveProfileId: () => "p-host",
    getProfileName: () => "Host Person",
    getProfileUuid: () => HOST_UUID,
    getRating: () => null,
  },
  location: { hostname: "quest.capades.io" },
};
window.SX.sxCanonicalTopicInfo = (tid) => tid !== "xqu0076" ? null : {
  id: tid, label: "Character Mortality",
  topic: { id: tid, name: "Character Mortality",
    poles: [
      { key: "plot-armored-arcs", label: "Plot-Armored Arcs" },
      { key: "telegraphed-fair-lethality",
        label: "Telegraphed Fair Lethality" },
    ],
    research: {
      "plot-armored-arcs": { reasonList: [
        { id: "R:xqu0076:plot-armored-arcs#1",
          text: "Plot armour protects investment." },
        { id: "R:xqu0076:plot-armored-arcs#2",
          text: "Story is the asset." },
      ] },
      "telegraphed-fair-lethality": { reasonList: [
        { id: "R:xqu0076:telegraphed-fair-lethality#1",
          text: "Warnings make death fair." },
      ] },
    } },
};
window.__sxGetReasonWeights = () => ({});

const catalog = [{ id: "xqu0076", label: "Character Mortality" }];
const agenda = room.normalizeAgenda({
  skin: "questcapades", source: "test", steps: [],
  topicIds: ["xqu0076"],
}, catalog);
room._ui.topicCatalogOverride = catalog;

function makeHost() {
  const host = new room.Session("host");
  host.code = "K7QX"; host.hostId = host.me; host.name = "Host Person";
  host.agenda = agenda;
  host.questions = room.agendaQuestions(agenda);
  host.info = { approval: false, distribution: "host",
    skin: "questcapades", agenda, questions: host.questions };
  const self = host.member(host.me);
  self.name = "Host Person"; self.admitted = true;
  host.focus = { topicId: "xqu0076", skin: "questcapades",
    stepIndex: -1, seq: 1, source: "host" };
  host.focusSeq = 1;
  return host;
}
const reasonEvent = (seq, mode, rid, pole) => ({
  seq, type: "reasons", skin: "questcapades", topic_id: "xqu0076",
  mode, source: "mcp-chat",
  reasons: [{ reason_id: rid, pole_key: pole, flank: "advocacy",
    state: "discussed" }],
});

test("m114 host applies seq3 add + seq4 replace, acks approve, participant list auto-reveals", async () => {
  const host = makeHost();
  const posted = [];
  host.post = async (kind, obj) => { posted.push([kind, obj]); return { ok: true }; };
  room._ui.session = host;
  room._ui._cuePaceMs = 30;
  const bodies = [];
  let pollResponse = { ok: true, events: [] };
  room._setMcpTransport(async (body) => {
    bodies.push(body);
    if (body.action === "create") return {
      room_id: "bind-1", room_code: "MCP123", skin: "questcapades",
      host_secret: "hs", bind_secret: "bs", status: "open",
      expires_at: "2027-12-16T20:00:00Z" };
    if (body.action === "poll") return pollResponse;
    if (body.action === "ack") return { ok: true };
    return { ok: true };
  });
  await room.createMcpBinding();
  pollResponse = { ok: true, events: [
    reasonEvent(3, "add", "R:xqu0076:plot-armored-arcs#1", "plot-armored-arcs"),
    reasonEvent(4, "replace", "R:xqu0076:telegraphed-fair-lethality#1",
      "telegraphed-fair-lethality"),
  ] };
  const t0 = Date.now();
  await room.pollMcpOnce();
  assert.ok(Date.now() - t0 >= 25,
    "second cue paced, not flashed in the same tick");
  const acks = bodies.filter((b) => b.action === "ack");
  assert.deepStrictEqual(acks.map((a) => [a.seq, a.status, a.decision]),
    [[3, "applied", "approve"], [4, "applied", "approve"]]);
  assert.deepStrictEqual(
    host.currentReasonHighlights().reasons.map((r) => r.reasonId),
    ["R:xqu0076:telegraphed-fair-lethality#1"],
    "replace reset the in-play set");
  assert.deepStrictEqual(
    host.currentReasonHighlights().historyReasons
      .map((r) => r.reasonId).sort(),
    ["R:xqu0076:plot-armored-arcs#1",
     "R:xqu0076:telegraphed-fair-lethality#1"],
    "running list keeps earlier discussed reasons");
  const reasonsPosts = posted.filter(([k]) => k === "reasons");
  assert.equal(reasonsPosts.length, 2, "broadcast to phones per cue");

  // Participant: live envelope, then replay via room info MAP.
  const guest = new room.Session("client");
  guest.me = "guest-1"; guest.hostId = host.me; guest.admitted = true;
  guest.focus = { topicId: "xqu0076", seq: 1 };
  guest.apply({ kind: "reasons", from: host.me },
    { reasonHighlights: reasonsPosts[1][1].reasonHighlights });
  let panel = room.reasonPanelHtml(guest, "xqu0076");
  assert.match(panel, /data-room-reasons/, "list auto-reveals live");
  assert.match(panel, /Warnings make death fair/);

  const replay = new room.Session("client");
  replay.me = "guest-2"; replay.hostId = host.me; replay.admitted = true;
  replay.apply({ kind: "info", from: host.me }, {
    approval: false, distribution: "host", skin: "questcapades",
    agenda, questions: host.questions,
    focus: host.focus,
    /* exactly what postAdmittedRoomState sends: the whole map */
    reasonHighlights: JSON.parse(JSON.stringify(host.reasonHighlights)),
  });
  assert.ok(replay.currentReasonHighlights(),
    "replay map applied, not dropped on validation");
  panel = room.reasonPanelHtml(replay, "xqu0076");
  assert.match(panel, /data-room-reasons/,
    "automatic Reasons list on replay");
  assert.match(panel, /Plot armour protects investment/,
    "earlier reason still in running list on replay");
  assert.match(panel, /Warnings make death fair/);
  room.stopMcpBinding("test stop");
});

test("m114 broadcast failure retries once, acks distinct slug", async () => {
  const host = makeHost();
  let posts = 0;
  host.post = async () => { posts++; throw { error: "relay down" }; };
  room._ui.session = host;
  const bodies = [];
  let pollResponse = { ok: true, events: [] };
  room._setMcpTransport(async (body) => {
    bodies.push(body);
    if (body.action === "create") return {
      room_id: "bind-2", room_code: "MCP124", skin: "questcapades",
      host_secret: "hs", bind_secret: "bs", status: "open",
      expires_at: "2027-12-16T20:00:00Z" };
    if (body.action === "poll") return pollResponse;
    return { ok: true };
  });
  await room.createMcpBinding();
  pollResponse = { ok: true, events: [
    reasonEvent(3, "add", "R:xqu0076:plot-armored-arcs#1", "plot-armored-arcs"),
  ] };
  await room.pollMcpOnce();
  assert.equal(posts, 2, "one retry before giving up");
  const ack = bodies.filter((b) => b.action === "ack").at(-1);
  assert.deepStrictEqual([ack.seq, ack.status, ack.decision],
    [3, "rejected-broadcast-failed", "reject"],
    "slug names the failure, never bare error");
  room.stopMcpBinding("test stop");
});

test("m114 server: reject advances acked_seq, reason_sync says rejected", () => {
  const host = fs.readFileSync(path.join(__dirname,
    "../site-tree/public_html/mcp-server/lib-rooms-host.php"), "utf8");
  assert.match(host,
    /\$decision === 'approve' \|\| \$decision === 'reject'\) \{\s*\n\s*\$store\['rooms'\]\[\$roomId\]\['acked_seq'\]/,
    "terminal reject is processed: acked_seq advances");
  const sync = fs.readFileSync(path.join(__dirname,
    "../site-tree/public_html/mcp-server/lib-rooms-sync.php"), "utf8");
  const reasonSync = sync.slice(sync.indexOf("function cap_reason_sync_state"),
    sync.indexOf("function cap_append_reason_event"));
  assert.match(reasonSync, /\$state = 'rejected';/,
    "latest rejected reads rejected, not confirmed-older");
  assert.match(reasonSync, /'rejection_reason'/,
    "rejection slug surfaced to facilitator");
  const cfg = fs.readFileSync(path.join(__dirname,
    "../app/js/modules/10h2e-sentinel-agenda-protocol-config.js"), "utf8");
  assert.match(cfg, /CUE PACING — one cue, then speak, then the next cue/);
});
