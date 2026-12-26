// Ghost suggested ratings (Dance inference ruling, 2026-12-17):
// inference allowed, committing unconfirmed inference is not.
// propose_rating -> host routes sealed pairwise to the named
// participant only -> dashed ghost beside the confirmed marker ->
// Confirm (or drag-adjust then Confirm) commits on their own
// phone; Dismiss commits nothing. Private, Veiled-safe, counts
// only back to the facilitator, flanks never blended.
const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
const room = require("../app/js/modules/10h-sentinel-room.js");

const read = (p) => readFileSync(p, "utf8");
room._ui.topicCatalogOverride = [
  { id: "xqu0076", label: "Character Mortality" },
  { id: "xda0002", label: "Close embrace" },
];

// Window stub: recording profile + canonical apply + reason weights.
const applied = [];
const tagged = [];
const notes = [];
global.window = {
  FlexcapadesStore: {
    getActiveProfileId: () => "pid-ada",
    getProfileName: () => "Ada",
    getRating: () => null,
  },
  SX: {
    State: {
      getSampleFlags: () => ({}),
      appendNote: (pid, topicId, text, shared) => {
        notes.push({ pid, topicId, text, shared });
        return true;
      },
    },
    sxCanonicalTopicInfo: (tid) => ({
      id: tid,
      topic: {
        id: tid,
        research: {
          self: { reasonList: [
            { id: "R:xqu0076#continuity", text: "Continuity matters" },
            { id: "R:xqu0076#copy", text: "A copy is still me" },
          ] },
          give: { reasonList: [
            { id: "R:xda0002#lead", text: "Leading feels natural" },
          ] },
        },
      },
    }),
    sxApplyCanonicalCandidate: (topicId, pid, candidate) => {
      applied.push({ topicId, pid, candidate });
      return [{ kind: "placement", flank: "advocacy" }];
    },
  },
  __sxSetReasonWeight: (pid, topicId, reasonId, weight, source, flank) => {
    tagged.push({ pid, topicId, reasonId, weight, source, flank });
    return true;
  },
  __sxGetReasonWeights: () => ({}),
};

const base = {
  client_id: "ghost-1",
  topic_id: "xqu0076",
  participant: "Ada",
  advocacy: { leaning: 40, appetite: 55 },
  reasons: [
    { reason_id: "R:xqu0076#continuity", pole_key: "self", flank: "advocacy" },
    { reason_id: "R:xqu0076#copy", pole_key: "self", flank: "receptivity" },
  ],
  basis: "Ada said continuity is what makes a person themselves",
};

// --- normalization / validation (client mirror of the server) ---
const proposal = room.normalizeGhostProposal(base);
assert.equal(proposal.flanks.advocacy.leaning, 40);
assert.equal(proposal.flanks.receptivity, undefined,
  "unsupported flank stays unset, never neutral");
assert.equal(proposal.reasons.length, 2);
assert.equal(proposal.reasons[0].included, true);
assert.equal(room.normalizeGhostProposal({ ...base, participant: "a participant" }), null,
  "unnamed/Veiled placeholder cannot be addressed");
assert.equal(room.normalizeGhostProposal({ ...base, participant: "Veiled" }), null);
assert.equal(room.normalizeGhostProposal({ ...base, basis: "  " }), null,
  "basis (attributed testimony) is required");
assert.equal(room.normalizeGhostProposal(
  { ...base, advocacy: { leaning: 101, appetite: 0 } }), null, "range enforced");
assert.equal(room.normalizeGhostProposal(
  { ...base, give: { leaning: 10, appetite: 10 } }), null,
  "advocacy and give vocabularies never mix");
assert.equal(room.normalizeGhostProposal(
  { ...base, advocacy: undefined, reasons: [] }), null,
  "empty proposal is an abstention, not a ghost");
const giveReceive = room.normalizeGhostProposal({
  client_id: "ghost-gr", topic_id: "xda0002", participant: "Ada",
  give: { leaning: 70, appetite: 80 },
  reasons: [{ reason_id: "R:xda0002#lead", pole_key: "give", flank: "give" }],
  basis: "Ada said leading feels natural",
});
assert.equal(giveReceive.flanks.give.leaning, 70);
assert.equal(giveReceive.flanks.receive, undefined, "give/receive stay separate");
const shape = room.normalizeGhostProposal({
  client_id: "ghost-shape", topic_id: "xqu0076", participant: "Ada",
  advocacy: { poles: { pure: 10, applied: 60 }, intensity: 70 },
  basis: "Ada kept returning to applied work",
});
assert.deepEqual(shape.flanks.advocacy.poles, { pure: 10, applied: 60 });
assert.ok(room.validateGhostProposal(base), "exact reason IDs validate");
assert.equal(room.validateGhostProposal({
  ...base,
  reasons: [{ reason_id: "R:xqu0076#nope", pole_key: "self", flank: "advocacy" }],
}), null, "unknown inferred reason rejects the whole proposal");

// Overlay maps give/receive onto the widget flanks, unset stays unset.
const overlay = room.ghostWidgetOverlay(giveReceive);
assert.equal(overlay.advocacy.leaning, 70);
assert.equal(overlay.receptivity, undefined);

(async () => {
  // --- host dispatch: pairwise to the named participant only ---
  const host = new room.Session("host");
  host.me = "host-1"; host.hostId = "host-1"; host.name = "Hosty";
  host.focus = { topicId: "xqu0076", seq: 1 };
  host.pair = await room.makeKeyPair();
  const adaPair = await room.makeKeyPair();
  const adaPub = await room.exportPub(adaPair);
  host.members = {
    "host-1": { id: "host-1", name: "Hosty", admitted: true, veil: false },
    "guest-ada": { id: "guest-ada", name: "Ada", admitted: true, veil: false, pub: adaPub },
    "guest-veil": { id: "guest-veil", name: "Vera", admitted: true, veil: true, pub: adaPub },
    "guest-ada2": { id: "guest-ada2", name: "Sam", admitted: true, veil: false, pub: adaPub },
    "guest-sam2": { id: "guest-sam2", name: "Sam", admitted: true, veil: false, pub: adaPub },
  };
  const posts = [];
  host.post = (kind, obj, to, key) => {
    posts.push({ kind, obj, to, pairwise: !!key });
    return Promise.resolve({ ok: true });
  };
  room._ui.session = host;
  room._ui.mcp = null;

  let res = await room.dispatchGhostAsHost({ ...base, client_id: "g-veil", participant: "Vera" });
  assert.equal(res.ok, false, "Veiled participant rejected plainly");
  assert.equal(res.error, "participant-not-addressable");
  res = await room.dispatchGhostAsHost({ ...base, client_id: "g-none", participant: "Nobody" });
  assert.equal(res.ok, false, "absent participant rejected");
  res = await room.dispatchGhostAsHost({ ...base, client_id: "g-amb", participant: "Sam" });
  assert.equal(res.ok, false, "ambiguous name rejected");
  assert.equal(posts.length, 0, "nothing shown on any rejection");

  res = await room.dispatchGhostAsHost(base);
  assert.equal(res.ok, true);
  assert.equal(posts.length, 1);
  assert.equal(posts[0].kind, "ghost", "sealed relay kind ghost");
  assert.equal(posts[0].to, "guest-ada", "addressed to the named participant only");
  assert.equal(posts[0].pairwise, true, "sealed pairwise, not room-key broadcast");
  res = await room.dispatchGhostAsHost(base);
  assert.equal(res.deduped, true, "client_id idempotent on the host phone");
  assert.equal(posts.length, 1, "retry does not re-send");

  // Host as participant: local apply, no relay post.
  res = await room.dispatchGhostAsHost({ ...base, client_id: "g-host", participant: "Hosty" });
  assert.equal(res.ok, true);
  assert.equal(posts.length, 1);
  assert.ok(room.ownGhostProposal("xqu0076"), "host ghost stored privately");
  delete host.ghostProposals.xqu0076;

  // --- guest receive: host-only authority, private panel ---
  const guest = new room.Session("client");
  guest.me = "guest-ada"; guest.hostId = "host-1"; guest.admitted = true;
  guest.name = "Ada";
  guest.focus = { topicId: "xqu0076", seq: 1 };
  room._ui.session = guest;
  guest.apply({ kind: "ghost", from: "guest-sam2" },
    { action: "ghost-proposal", proposal: base });
  assert.equal(room.ownGhostProposal("xqu0076"), null,
    "non-host ghost proposal ignored");
  guest.apply({ kind: "ghost", from: "host-1" },
    { action: "ghost-proposal", proposal: base });
  const own = room.ownGhostProposal("xqu0076");
  assert.ok(own, "host ghost proposal stored");
  const panel = room.ghostPanelHtml(guest, "xqu0076");
  assert.match(panel, /Suggested rating — unconfirmed/);
  assert.ok(!/ghost/i.test(panel.replace(/data-room-ghost[^" ]*/g, "")), "panel wording says suggested rating, never ghost");
  assert.match(panel, /continuity is what makes a person themselves/);
  assert.match(panel, /◐ Continuity matters/);
  assert.match(panel, /data-room-ghost-confirm/);
  assert.match(panel, /data-room-ghost-dismiss/);
  assert.match(panel, /Only Confirm records anything/);

  // Inferred-reason toggle excludes without writing any tag.
  assert.equal(room.toggleGhostReason(
    { reasonId: "R:xqu0076#copy", flank: "receptivity" }), true);
  assert.equal(own.reasons[1].included, false);
  assert.equal(tagged.length, 0, "toggle writes nothing before Confirm");
  assert.match(room.ghostPanelHtml(guest, "xqu0076"), /excluded/);

  // Ghost never enters rating-state forwarding or aggregates.
  const snapshot = room.buildRatingStateSnapshot(host);
  assert.ok(!JSON.stringify(snapshot).includes("continuity is what"),
    "basis never in rating_state");
  assert.ok(!JSON.stringify(snapshot).includes("ghost-1"),
    "client_id never in rating_state");
  assert.ok(!room.roomStateAggregateText().includes("continuity is what"),
    "basis never in aggregate text");

  // --- dismiss commits nothing ---
  room._ui.session = host;
  host.focus = { topicId: "xqu0076", seq: 1 };
  await room.dispatchGhostAsHost({ ...base, client_id: "g-dismiss", participant: "Hosty" });
  const appliedBefore = applied.length;
  const taggedBefore = tagged.length;
  res = room.dismissGhost();
  assert.equal(res.ok, true);
  assert.equal(applied.length, appliedBefore, "dismiss applies no rating");
  assert.equal(tagged.length, taggedBefore, "dismiss tags no reasons");
  assert.equal(room.ownGhostProposal("xqu0076"), null);
  assert.deepEqual(host._ghostStateQueue.at(-1),
    { clientId: "g-dismiss", state: "dismissed" },
    "dismiss syncs a count only (client_id + state)");

  // --- confirm commits flanks + included reasons + provenance ---
  await room.dispatchGhostAsHost({ ...base, client_id: "g-confirm", participant: "Hosty" });
  const ownHost = room.ownGhostProposal("xqu0076");
  ownHost.reasons[1].included = false;
  res = room.confirmGhost();
  assert.equal(res.ok, true);
  const lastApply = applied.at(-1);
  assert.equal(lastApply.topicId, "xqu0076");
  assert.deepEqual(lastApply.candidate.flanks.advocacy, { leaning: 40, appetite: 55 });
  assert.equal(lastApply.candidate.flanks.receptivity, undefined,
    "confirm preserves the unproposed flank by not touching it");
  assert.equal(tagged.at(-1).reasonId, "R:xqu0076#continuity");
  assert.equal(tagged.at(-1).source, "manual");
  assert.ok(!tagged.some((t) => t.reasonId === "R:xqu0076#copy"),
    "excluded inferred reason is not tagged");
  assert.match(notes.at(-1).text, /\[suggested rating confirmed\]/);
  assert.equal(notes.at(-1).shared, false, "provenance note is private");
  assert.deepEqual(host._ghostStateQueue.at(-1),
    { clientId: "g-confirm", state: "confirmed" });
  assert.equal(room.ownGhostProposal("xqu0076"), null, "ghost clears on confirm");

  // --- adjust then confirm commits the adjusted candidate ---
  await room.dispatchGhostAsHost({ ...base, client_id: "g-adjust", participant: "Hosty" });
  room.ownGhostProposal("xqu0076").adjusted = {
    raw: { advocacy: { intensity: 20 }, receptivity: { intensity: 0 } },
    detail: { adv: 15, advApp: 20, rec: null, recApp: 0 },
  };
  res = room.confirmGhost();
  assert.equal(res.ok, true);
  assert.equal(applied.at(-1).candidate.detail.adv, 15,
    "adjusted drag is what Confirm commits");
  assert.match(notes.at(-1).text, /after adjustment/);

  room._ui.session = null;
  room._ui.topicCatalogOverride = null;

  // --- server contract pins ---
  /* Phase 2 slice A: endpoint source = mcp.php + tool-schema.php + tool-registry.php. */
  const mcp = read("site-tree/public_html/mcp-server/mcp.php")
    + "\n" + read("site-tree/public_html/mcp-server/mcp-helpers-lib.php")
    + "\n" + read("site-tree/public_html/mcp-server/mcp-room-tools-lib.php")
    + "\n" + read("site-tree/public_html/mcp-server/mcp-record-tools-lib.php")
    + read("site-tree/public_html/mcp-server/tool-schema.php")
    + read("site-tree/public_html/mcp-server/tool-registry.php")
  /* Phase 2 slice D: lib.php seams (oauth/rooms/ratings) read as one. */
  const lib = read("site-tree/public_html/mcp-server/lib.php")
      + "\n" + read("site-tree/public_html/mcp-server/lib-oauth.php")
      + "\n" + read("site-tree/public_html/mcp-server/lib-rooms.php")
      + "\n" + read("site-tree/public_html/mcp-server/lib-rooms-setup.php")
      + "\n" + read("site-tree/public_html/mcp-server/lib-rooms-sync.php")
      + "\n" + read("site-tree/public_html/mcp-server/lib-rooms-host.php")
      + "\n" + read("site-tree/public_html/mcp-server/lib-ratings.php");
  const relay = read("site-tree/public_html/hosted/api/relay.php");
  const client = require("./helpers/family-source.cjs").roomSource() +
    (read("app/js/modules/10h2a-sentinel-agenda-core.js") + read("app/js/modules/10h2b-sentinel-agenda-markers.js") + read("app/js/modules/10h2d-sentinel-agenda-preview.js") + read("app/js/modules/10h2c-sentinel-agenda-suggested.js") + read("app/js/modules/10h2e-sentinel-agenda-protocol-config.js") + read("app/js/modules/10h2-sentinel-agenda.js")); // seam 3: agenda/focus moved out
  const hostCore = read("app/js/modules/03f0-canonical-widget-host.js");
  const widget = read("site-tree/public_html/widgets/placard-widget.js");
  const guide = read("docs/mcp-room-host-guide-2026-12-16.md");

  for (const needle of [
    "'name' => 'propose_rating'",
    "'propose_rating' => ['scope' => 'capades.write'",
    "committing unconfirmed inference is not",
    "insufficient_evidence",
    "abstained_insufficient_evidence",
    "normalize_ghost_proposal",
    "cap_record_ghost_event",
    "shown_in_chat_unconfirmed",
    "ghost_solo_seed",
    "cap_require_adult_room_binding($args['room_binding'] ?? null, $skin)",
    "a Veiled or unnamed participant cannot be",
    "this is a give/receive topic: propose give and/or receive",
    "missing is no position, never neutral",
    "Confirm suggested rating",
    "Suggested rating dismissed — nothing was recorded",
    "ghost_confirmed by participant".replace("_", " "),
    "or by the model only when that person explicitly requests or authorizes recording, revising, or removing their rating",
    "Within that explicit authorization the model may record, revise, or remove the rating (stance=null removes it)",
    "Never invent a rating or silently create, modify, or remove one without the person\\'s authorization",
    "Inference is wanted, but inferred ratings must not be committed here: surface them with propose_rating as a private suggested rating",
    "This is the required route for inferred ratings",
    "Use record_rating directly only for a widget movement/suggested-rating confirmation or a change the person explicitly requests or authorizes",
    "'detail' => ['type' => ['object', 'null']",
    "preserve unmodified flanks/fields exactly and never fabricate a missing flank",
  ]) assert.ok(mcp.includes(needle), `mcp carries ${needle}`);
  assert.ok(!mcp.includes("The model should not call this to invent a rating"),
    "old over-restrictive record_rating description is gone");
  for (const needle of [
    "cap_record_ghost_event", "cap_ghost_sync_state",
    "'ghost_sync' => cap_ghost_sync_state($room)",
    "'values_reported' => false",
    "'participant_reported' => false",
    "host_ghost_state", "ghost_not_delivered",
    "confirmed_by_participant", "dismissed_by_participant",
    "'deduped' => true",
  ]) assert.ok(lib.includes(needle), `lib carries ${needle}`);
  assert.ok(relay.includes("'ghost'"), "relay allows ghost kind");
  for (const needle of [
    '"ghost": function (env, msg)', '"ghost-proposal"', '"ghost-state"',
    "participant-not-addressable",
    "pairwiseKey(s.pair.privateKey, member.pub)",
    "deferWrites: function () { return !!ownGhostProposal(q2.id); }",
    "sxApplyCanonicalCandidate",
    "SUGGESTED RATINGS — inference is wanted; committing unconfirmed inference is not",
    "Use record_rating directly only for a widget movement/suggested-rating confirmation or when the person explicitly requests or authorizes recording, revising, or removing a rating in the authorized profile; never invent or silently modify/remove one.",
    "SPEAKER IDENTIFICATION (hold-to-talk)",
    "Hold to talk",
    "transfers from", // toggle steals immediately, no queue/host-seize button
  ]) assert.ok(client.includes(needle), `client carries ${needle}`);
  assert.ok(!client.includes("Seize floor (host)"), "no seizure label remains");
  for (const needle of [
    "sxApplyCanonicalCandidate", "deferWrites", "onProvisional",
    "An unproposed flank",
  ]) assert.ok(hostCore.includes(needle), `canonical host carries ${needle}`);
  for (const needle of [
    "pw-xs-ghost-puck", "is-inferred", "__sxSetGhost",
    "Suggested rating — unconfirmed",
  ]) assert.ok(widget.includes(needle), `widget carries ${needle}`);

  for (const needle of [
    "the model may also call it when the\nperson explicitly requests or authorizes recording, revising, or\nremoving a rating in the authorized profile partition",
    "Inferred ratings are\nwanted as suggested ratings through `propose_rating`, not as\ndirect commits",
    "a missing rating means no position, never\nneutral",
  ]) assert.ok(guide.includes(needle), `guide carries ${needle}`);

  console.log("ghost-ratings: PASS");
})().catch((err) => {
  console.error(err);
  process.exit(1);
});

{
  const roomSrc = require("./helpers/family-source.cjs").roomSource() +
    (require("node:fs").readFileSync("app/js/modules/10h2a-sentinel-agenda-core.js", "utf8") + require("node:fs").readFileSync("app/js/modules/10h2b-sentinel-agenda-markers.js", "utf8") + require("node:fs").readFileSync("app/js/modules/10h2d-sentinel-agenda-preview.js", "utf8") + require("node:fs").readFileSync("app/js/modules/10h2c-sentinel-agenda-suggested.js", "utf8") + require("node:fs").readFileSync("app/js/modules/10h2e-sentinel-agenda-protocol-config.js", "utf8") + require("node:fs").readFileSync("app/js/modules/10h2-sentinel-agenda.js", "utf8")); // seam 3: agenda/focus moved out
  assert.match(roomSrc, /participant-ambiguous/);
  assert.match(roomSrc, /m\.id === s\.floor\.holder\.id/);
  assert.match(roomSrc, /if \(!updateGhostPanel\(\)\) renderLive\(true\)/);
}
{
  const roomSrc = require("./helpers/family-source.cjs").roomSource();
  assert.match(roomSrc, /ensureAddressableRoomName/);
  assert.doesNotMatch(roomSrc, /"Guest-" \+/, "profiles are never renamed Guest-XXXX");
  assert.match(roomSrc, /store\.setProfileName\(identity\.pid, hint\)/, "only a real typed name renames a generic profile");
}
