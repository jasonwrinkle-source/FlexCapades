/* Breakout subgroups (Jason, 2026-12-18): large room splits into
   subgroups of about ten, each with its own facilitator chat AI;
   ratings pool only through group-shared opt-in; reconvene
   discusses across groups. Minimal UI: host split/reconvene,
   facilitator copy-prompt, guests see own subgroup + overlay. */
"use strict";
const assert = require("node:assert");
const fs = require("node:fs");
const room = require("../app/js/modules/10h-sentinel-room.js");

function makeHost(n) {
  const s = new room.Session("host");
  s.hostId = s.me; s.code = "K7QX";
  s.info = { distribution: "everyone",
    sharing: { maxAudience: "group" }, skin: "questcapades" };
  s.agenda = room.normalizeAgenda({ topicIds: ["t1", "t2"],
    topics: [{ id: "t1", label: "One" }, { id: "t2", label: "Two" }] });
  s.questions = room.agendaQuestions(s.agenda);
  const self = s.member(s.me);
  self.name = "Host"; self.admitted = true;
  self.share = room.normalizeShareConsent(
    { audience: "group", scope: "agenda", seq: 1 }, s.info);
  for (let i = 1; i < n; i++) {
    const m = s.member("guest-" + i);
    m.name = "Person" + i; m.admitted = true;
    m.share = room.normalizeShareConsent(
      { audience: "group", scope: "agenda", seq: 1 }, s.info);
  }
  return s;
}

(async () => {
  // Balanced split: 25 -> 9+8+8 at size 10; host facilitates Group 1;
  // every admitted seat in exactly one subgroup.
  const host = makeHost(25);
  const plan = room.planBreakoutGroups(host, 10);
  assert.deepStrictEqual(plan.groups.map((g) => g.memberIds.length), [9, 8, 8]);
  assert.strictEqual(plan.groups[0].facilitatorId, host.me);
  const all = plan.groups.flatMap((g) => g.memberIds);
  assert.strictEqual(new Set(all).size, 25);
  plan.groups.forEach((g) => assert.ok(g.memberIds.includes(g.facilitatorId)));
  host.applyBreakoutState(plan);
  assert.ok(room.breakoutActive(host));

  // Late joiner lands in a smallest group, never as facilitator.
  const late = room.breakoutWithMember(host, "guest-late");
  const lateGroup = late.groups.find((g) => g.memberIds.includes("guest-late"));
  assert.ok(lateGroup.memberIds.length <= 9);
  assert.notStrictEqual(lateGroup.facilitatorId, "guest-late");

  // Facilitator departure: next member succeeds, nobody duplicated.
  const fac2 = plan.groups[1].facilitatorId;
  const shrunk = room.breakoutWithoutMember(host, fac2);
  const g2 = shrunk.groups.find((g) => g.id === "group-2");
  assert.ok(!g2.memberIds.includes(fac2));
  assert.strictEqual(g2.facilitatorId, g2.memberIds[0]);

  // Scoped focus: a client follows only its own facilitator.
  const client = new room.Session("client");
  client.me = plan.groups[1].memberIds[1];
  client.hostId = host.me; client.admitted = true;
  client.agenda = host.agenda; client.questions = host.questions;
  client.info = host.info;
  Object.keys(host.members).forEach((id) => {
    const m = client.member(id);
    Object.assign(m, host.members[id]);
  });
  client.apply({ kind: "breakout", from: "guest-3" },
    { action: "state", breakout: plan });
  assert.strictEqual(client.breakout, null,
    "assignment state only from the room host");
  client.apply({ kind: "breakout", from: host.me },
    { action: "state", breakout: plan });
  assert.ok(room.breakoutActive(client));
  const otherFac = plan.groups[2].facilitatorId;
  client.apply({ kind: "breakout", from: otherFac },
    { action: "focus", groupId: "group-3",
      focus: { topicId: "t2", seq: 5, source: "mcp-chat" } });
  assert.strictEqual(client.focus, null,
    "another subgroup's facilitator must not move my phone");
  client.apply({ kind: "breakout", from: fac2 },
    { action: "focus", groupId: "group-2",
      focus: { topicId: "t2", seq: 1, source: "mcp-chat" } });
  assert.strictEqual(client.focus.topicId, "t2");
  client.apply({ kind: "breakout", from: fac2 },
    { action: "focus", groupId: "group-2",
      focus: { topicId: "t1", seq: 0, source: "mcp-chat" } });
  assert.strictEqual(client.focus.topicId, "t2", "stale scoped focus ignored");

  // Pooling: overlay + rating snapshot use group-shared opt-ins
  // only. Private, host-only and Veiled never enter, even though
  // the host phone holds a host-only copy.
  const ids = Object.keys(host.members);
  const setRating = (id, audience, value, veil) => {
    const m = host.members[id];
    m.ratings.t1 = { advocacy: { leaning: value, appetite: 50 } };
    m.done.t1 = true; m.veil = !!veil;
    m.share = room.normalizeShareConsent(
      { audience, scope: "agenda", veiled: !!veil, seq: 2,
        hostId: host.me }, host.info);
  };
  setRating(ids[1], "group", 40);
  setRating(ids[2], "private", -90);
  setRating(ids[3], "host", 90);
  setRating(ids[4], "group", 10, true);
  const overlay = room.buildGroupOverlay(host);
  const t1 = overlay.topics.find((t) => t.topicId === "t1");
  const values = t1.series.flatMap((s) => s.values);
  assert.ok(values.includes(40), "group-shared value pools");
  assert.ok(!values.includes(-90) && !values.includes(90) && !values.includes(10),
    "private/host-only/Veiled excluded from pooled overlay");
  assert.match(room.breakoutAggregateText(host), /group-shared opt-ins only/);
  assert.ok(!room.breakoutAggregateText(host).includes("Person3"),
    "aggregate names nobody");

  // Rating snapshot forwarded to a subgroup facilitator is scoped
  // to that subgroup and still group-shared only.
  const facSession = new room.Session("client");
  facSession.me = fac2; facSession.hostId = host.me;
  facSession.admitted = true; facSession.info = host.info;
  facSession.agenda = host.agenda; facSession.questions = host.questions;
  facSession.focus = { topicId: "t1", seq: 1 };
  Object.keys(host.members).forEach((id) => {
    Object.assign(facSession.member(id), host.members[id]);
  });
  facSession.applyBreakoutState(plan);
  const snap = room.buildRatingStateSnapshot(facSession);
  assert.strictEqual(snap.admitted_count, plan.groups[1].memberIds.length,
    "snapshot covers only the facilitator's subgroup");
  const sharedNames = Object.values(snap.topics)
    .flatMap((t) => t.shared.map((x) => x.name));
  assert.ok(!sharedNames.includes("Person3"),
    "host-only rating never forwarded to subgroup facilitator");

  // Subgroup prompt + create payload: scoped, no whole-room config,
  // metadata only (no member names server-side).
  const payload = room.mcpCreatePayload(facSession,
    "123e4567-e89b-12d3-a456-426614174000");
  assert.strictEqual(payload.breakout.group_id, "group-2");
  assert.strictEqual(payload.config, null);
  assert.ok(!JSON.stringify(payload.breakout).includes("Person"),
    "breakout metadata carries no names");
  const prompt = room.mcpPromptText("code", "questcapades",
    room.mcpAgendaPayload(facSession),
    { breakout: { id: "group-2", label: "Group 2" } });
  assert.match(prompt, /ONE breakout subgroup/);
  assert.match(prompt, /do not call update_room_config during breakout/);
  assert.match(prompt, /private, host-only and Veiled ratings are never reported/);

  // Config event during breakout is rejected, never applied.
  room._ui.session = facSession;
  room._ui.mcp = { bindingId: "b1", hostSecret: "s", breakout: payload.breakout };
  const posts = [];
  room._setMcpTransport(async (body) => { posts.push(body); return { ok: true }; });
  await room.applyMcpEvent({ seq: 7, type: "config",
    config: { facilitator_mode: "participate" } });
  assert.ok(posts.some((b) => b.action === "ack" &&
    b.status === "rejected-breakout-config"),
    "subgroup config write rejected");
  room._setMcpTransport(null);
  room._ui.session = null; room._ui.mcp = null;

  // Minimal UI budget.
  const guestHtml = room.breakoutHtml(client, "main");
  assert.match(guestHtml, /Group 2/);
  assert.ok(!guestHtml.includes("data-room-breakout-start"));
  assert.ok(!guestHtml.includes("data-room-breakout-reconvene"));
  assert.ok(!guestHtml.includes("data-room-breakout-copy"),
    "non-facilitator guest gets no controls");
  assert.match(room.breakoutHtml(facSession, "main"), /data-room-breakout-copy[^>]*>Copy subgroup prompt for AI</, "facilitator copy forefront on main surface");
  assert.ok(!room.breakoutHtml(facSession, "controls").includes("data-room-breakout-copy"), "no duplicate copy button in drawer");
  assert.match(room.breakoutHtml(host, "controls"), /data-room-breakout-reconvene/);
  const plainHost = makeHost(3);
  assert.match(room.breakoutHtml(plainHost, "controls"), /data-room-breakout-start/);
  assert.strictEqual(room.breakoutHtml(client, "main"), guestHtml);

  // Server contract: breakout metadata sanitized, subgroup config
  // refused both doors, no tool-description change (no refresh).
  /* Phase 2 slice D: lib.php seams (oauth/rooms/ratings) read as one. */
  const lib = fs.readFileSync("site-tree/public_html/mcp/lib.php", "utf8")
      + "\n" + fs.readFileSync("site-tree/public_html/mcp/lib-oauth.php", "utf8")
      + "\n" + fs.readFileSync("site-tree/public_html/mcp/lib-rooms.php", "utf8")
      + "\n" + fs.readFileSync("site-tree/public_html/mcp/lib-ratings.php", "utf8");
  const mcp = fs.readFileSync("site-tree/public_html/mcp/mcp.php", "utf8");
  assert.match(lib, /function cap_sanitize_breakout/);
  assert.match(lib, /breakout_config_forbidden/);
  assert.match(mcp, /breakout subgroup connection; whole-room config/);

  // Stager group builder (Jason, 2026-12-19): balanced
  // auto-split, drag/tap assignment, staged groups honored.
  const split = room.balancedSplitKeys(
    ["a","b","c","d","e","f","g","h","i","j","k"], 5);
  assert.deepStrictEqual(split.groups.map((g) => g.length), [4, 4, 3],
    "auto-split sizes differ by at most one");
  let staged = room.assignStagedGroup(split, "a", 2);
  assert.ok(staged.groups[2].includes("a") && !staged.groups[0].includes("a"),
    "tap/drag assignment moves the profile");
  staged = room.assignStagedGroup(staged, "a", null);
  assert.ok(!staged.groups.flat().includes("a"), "assign to Unassigned removes");
  const stagedHost = makeHost(7);
  Object.keys(stagedHost.members).forEach((id, i) => {
    stagedHost.members[id].profileUuid = "uuid-" + i;
  });
  const stagedPlan = room.planBreakoutGroups(stagedHost, 5, {
    stagedPlan: { size: 3, groups: [["uuid-1", "uuid-2"], ["uuid-3"]] }
  });
  const byUuid = {};
  Object.keys(stagedHost.members).forEach((id) => {
    byUuid[stagedHost.members[id].profileUuid] = id;
  });
  const gOf = (u) => stagedPlan.groups.findIndex((g) =>
    g.memberIds.includes(byUuid[u]));
  assert.strictEqual(gOf("uuid-1"), gOf("uuid-2"),
    "staged groupmates stay together at breakout start");
  assert.notStrictEqual(gOf("uuid-3"), gOf("uuid-1"),
    "staged groups stay separate");
  assert.strictEqual(
    new Set(stagedPlan.groups.flatMap((g) => g.memberIds)).size, 7,
    "unassigned fill in, nobody lost or duplicated");
  const sizes = stagedPlan.groups.map((g) => g.memberIds.length);
  assert.ok(Math.max(...sizes) - Math.min(...sizes) <= 2,
    "unassigned fill the smallest group, sizes stay balanced");
  const castSrc = fs.readFileSync(
    "app/js/modules/10g-cast-builder-evaluate.js", "utf8");
  assert.match(castSrc, /data-breakout-autosplit/, "Stager auto-split button");
  assert.match(castSrc, /data-breakout-chip/, "draggable/tappable name chips");
  assert.match(castSrc, /data-breakout-group/, "group drop/tap targets");

  // Grouping strategies: similar/complementary/different
  // views, age, material/mental level self-provided only.
  const entries = [
    { key: "a", score: -90, age: 20, material: 1, mental: 5 },
    { key: "b", score: -80, age: 22, material: 1, mental: 4 },
    { key: "c", score: 0, age: 45, material: 3, mental: 3 },
    { key: "d", score: 80, age: 60, material: 5, mental: 2 },
    { key: "e", score: 90, age: 65, material: 5, mental: 1 },
    { key: "f", score: null, age: null, material: null, mental: null }
  ];
  const similar = room.strategySplitEntries(entries, 3, "similar");
  assert.deepStrictEqual(similar.groups, [["a", "b", "c"], ["d", "e", "f"]],
    "similar views cluster contiguously, unknown last");
  const different = room.strategySplitEntries(entries, 3, "different");
  assert.deepStrictEqual(different.groups, [["a", "c", "e"], ["b", "d", "f"]],
    "different views: every group spans the range");
  const complementary = room.strategySplitEntries(entries, 3, "complementary");
  assert.ok(complementary.groups.some((g) => g.includes("a") && g.includes("e")),
    "complementary pairs opposite extremes");
  const byAge = room.strategySplitEntries(entries, 3, "age");
  assert.deepStrictEqual(byAge.groups, [["a", "b", "c"], ["d", "e", "f"]],
    "age bands contiguous, unstated last");
  const byMaterial = room.strategySplitEntries(entries, 3, "material");
  assert.deepStrictEqual(byMaterial.groups, [["a", "b", "c"], ["d", "e", "f"]],
    "material level bands contiguous");
  const byMental = room.strategySplitEntries(entries, 3, "mental");
  assert.deepStrictEqual(byMental.groups, [["e", "d", "c"], ["b", "a", "f"]],
    "mental level bands contiguous, unknown last");
  for (const strat of room.GROUP_STRATEGIES) {
    const r = room.strategySplitEntries(entries, 3, strat);
    const sizes = r.groups.map((g) => g.length);
    assert.ok(Math.max(...sizes) - Math.min(...sizes) <= 1,
      strat + " stays balanced");
    assert.strictEqual(new Set(r.groups.flat()).size, 6, strat + " keeps everyone");
  }
  // Self-provided only: explicit label or field, never inferred.
  assert.strictEqual(room.selfProvidedLevel(
    { about: "hi, material level: 3, love maps" }, "material"), 3);
  assert.strictEqual(room.selfProvidedLevel(
    { mentalLevel: 4 }, "mental"), 4);
  assert.strictEqual(room.selfProvidedLevel(
    { about: "I am very materialistic and mental" }, "material"), null,
    "no label, no level — never inferred");
  assert.strictEqual(room.selfProvidedLevel(null, "mental"), null);
  const castSrc2 = fs.readFileSync(
    "app/js/modules/10g-cast-builder-evaluate.js", "utf8");
  assert.match(castSrc2, /data-breakout-strategy/, "strategy selector in Stager");
  assert.match(castSrc2, /Similar views/);
  assert.match(castSrc2, /Material level \(self-provided\)/);

  console.log("breakout-subgroups: all assertions passed");
})().catch((e) => { console.error(e); process.exit(1); });
