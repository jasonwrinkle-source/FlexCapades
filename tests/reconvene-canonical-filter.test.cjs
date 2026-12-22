/* Reconvene filter-up (Jason, 2026-12-18): subgroup proposed
   topics / breadcrumb reasons filter toward canonical only by
   explicit opt-in twice — holding phone ticks to offer sealed to
   host, host ticks again for the candidate packet. Nothing is
   offered, packeted, or made canonical by default. */
"use strict";
const assert = require("node:assert");
const fs = require("node:fs");
const room = require("../app/js/modules/10h-sentinel-room.js");
const src = fs.readFileSync("app/js/modules/10h-sentinel-room.js", "utf8") +
  fs.readFileSync("app/js/modules/10h43-sentinel-mcp-binding.js", "utf8") +
  fs.readFileSync("app/js/modules/10h32-sentinel-canonical.js", "utf8");

const topic = room.normalizeCanonicalCandidate({
  kind: "topic", id: "local:abcd1234efgh", name: "Evening prayer",
  question: "How should evening prayer be shaped?",
  poles: [{ key: "liturgical", label: "Liturgical" },
          { key: "spontaneous", label: "Spontaneous" }],
  research: { liturgical: { reasonList: [
    { id: "r1", text: "Shared words carry tired people" }] } },
  provenance: { why: "No existing topic asks about daily rhythm" },
  participant: "Secret Name",
}, "Group 2");
assert.ok(topic);
assert.strictEqual(topic.groupLabel, "Group 2");
assert.strictEqual(topic.reasons.length, 1);
assert.ok(!JSON.stringify(topic).includes("Secret Name"),
  "names never ride a candidate");

const reason = room.normalizeCanonicalCandidate({
  classification: "additional_reason", wording: "Continuity of friendships",
  topicId: "t1", poleKey: "story", flank: "advocacy",
  participant: "Secret Name", confirmed: true,
}, "Group 1");
assert.ok(reason);
assert.ok(!JSON.stringify(reason).includes("Secret Name"));
assert.strictEqual(room.normalizeCanonicalCandidate({
  classification: "additional_reason", wording: "Unconfirmed",
  topicId: "t1", confirmed: false,
}), null, "unconfirmed breadcrumb never filters up");
assert.strictEqual(room.normalizeCanonicalCandidate({
  kind: "topic", id: "t1", question: "Canonical already?",
  poles: [{ key: "a", label: "A" }, { key: "b", label: "B" }],
}), null, "only local proposed topics are candidates");

function makeSession(role, phase) {
  const s = new room.Session(role);
  s.hostId = role === "host" ? s.me : "host-1";
  s.info = { skin: "forescapades", distribution: "everyone",
    sharing: { maxAudience: "group" } };
  const self = s.member(s.me); self.name = "Me"; self.admitted = true;
  s.breakout = room.normalizeBreakout({ phase, seq: 2, size: 10,
    groups: [{ id: "group-1", label: "Group 1",
      facilitatorId: s.hostId, memberIds: [s.hostId, s.me] }] });
  return s;
}

// Panel appears only at reconvene, checkboxes unchecked by default.
const guest = makeSession("client", "reconvene");
guest.proposedTopics[topic.id] = {
  id: topic.id, name: topic.name, question: topic.question,
  poles: topic.poles, research: {}, provenance: { why: topic.why } };
guest.breadcrumbs = [{ classification: "additional_reason",
  wording: "Continuity of friendships", topicId: "t1",
  poleKey: "story", flank: "advocacy", confirmed: true }];
const own = room.ownCanonicalCandidates(guest);
assert.strictEqual(own.length, 2);
const guestHtml = room.canonicalFilterHtml(guest);
assert.match(guestHtml, /Filter toward canonical/);
assert.match(guestHtml, /nothing filters up unless you tick it/i);
assert.match(guestHtml, /data-room-canonical-offer/);
assert.ok(!guestHtml.includes("checked"),
  "explicit opt-in: nothing pre-ticked");
const during = makeSession("client", "breakout");
during.proposedTopics = guest.proposedTopics;
assert.strictEqual(room.canonicalFilterHtml(during), "",
  "no filter panel during breakout");

// Host receives only in reconvene, from admitted senders; storing
// is not adoption and the packet holds only host-ticked items.
const host = makeSession("host", "reconvene");
const sender = host.member("guest-9");
sender.name = "Guest"; sender.admitted = true;
host.apply({ kind: "breakout", from: "guest-9" },
  { action: "canonical-candidates", groupLabel: "Group 2",
    candidates: [topic, reason] });
assert.strictEqual(Object.keys(host.canonicalCandidates).length, 2);
const stranger = host.member("guest-x"); stranger.admitted = false;
host.apply({ kind: "breakout", from: "guest-x" },
  { action: "canonical-candidates", groupLabel: "Group 3",
    candidates: [Object.assign({}, reason, { wording: "Sneaky" })] });
assert.strictEqual(Object.keys(host.canonicalCandidates).length, 2,
  "unadmitted sender cannot offer candidates");
const hostHtml = room.canonicalFilterHtml(host);
assert.match(hostHtml, /Copy canonical candidate packet/);
assert.ok(!hostHtml.includes("checked"), "host opt-in also starts unticked");

const packet = room.canonicalCandidatePacketText([topic], "forescapades");
assert.match(packet, /Explicitly opted in twice/);
assert.match(packet, /not canonical, not a skin edit/);
assert.match(packet, /Evening prayer/);
assert.ok(!packet.includes("Continuity of friendships"),
  "packet holds only ticked items");

// Wiring: sealed pairwise offer, no new relay kind, prompt rule.
assert.match(src, /action: "canonical-candidates"/);
assert.match(src, /pairwiseKey\(s\.pair\.privateKey, s\.info\.hostPub\)/);
assert.match(src, /never offer, promise, or announce canonical adoption/);
const relay = fs.readFileSync(
  "site-tree/public_html/hosted/api/relay.php", "utf8");
assert.match(relay, /'breakout'/);

console.log("reconvene-canonical-filter.test.cjs: all assertions passed");
