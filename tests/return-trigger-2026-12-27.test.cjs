/* Return trigger (Jason, 2026-12-27): parked answered /
   partner rated / recap ready wait in Session as the reason
   to return — better than a reconvene date. Pull only:
   no notifications, device-local, existing consent only. */
const test = require("node:test");
const assert = require("node:assert");
const fs = require("node:fs");
const rr = require("../app/js/modules/10h61-recent-rooms.js");
const NOW = Date.parse("2026-12-27T18:00:00Z");
const DAY = 24 * 3600 * 1000;

function packet(over) {
  return Object.assign({
    people_key: "uuid-jason|uuid-shel",
    participants: ["Jason", "Shel"], room_code: "ROOM1",
    created_at: NOW - DAY, expires_at: NOW + 13 * DAY,
    revoked: false, receipt_topics: [],
    items: [
      { id: "q1", kind: "question", outcome: "answered",
        text: "Who covers holidays?", revoked_by: [] },
      { id: "q2", kind: "question", outcome: "parked",
        text: "Budget?", revoked_by: [] },
      { id: "c1", kind: "commitment", outcome: null,
        text: "Draft the rota.", revoked_by: [] }]
  }, over || {});
}

test("answered + recap derive from approved packet, answered first", () => {
  const out = rr.returnTriggers(null, [packet()], NOW);
  assert.deepEqual(out.map((t) => t.kind),
    ["parked_answered", "recap_ready"]);
  assert.equal(out[0].text, "Who covers holidays?");
  assert.equal(out[1].parked, 1);
  assert.equal(out[1].commitments, 1);
  assert.equal(out[0].roomCode, "ROOM1");
});

test("expired, revoked, unkeyed, withdrawn packets get silence", () => {
  assert.equal(rr.returnTriggers(null,
    [packet({ expires_at: NOW })], NOW).length, 0);
  assert.equal(rr.returnTriggers(null,
    [packet({ revoked: true })], NOW).length, 0);
  assert.equal(rr.returnTriggers(null,
    [packet({ people_key: "" })], NOW).length, 0);
  const withdrawn = packet();
  withdrawn.items = withdrawn.items.map((i) =>
    Object.assign({}, i, { revoked_by: ["Shel"] }));
  assert.equal(rr.returnTriggers(null, [withdrawn], NOW).length, 0);
});

test("dismissal sticks; a newly answered question resurfaces", () => {
  let out = rr.returnTriggers(null, [packet()], NOW);
  let state = rr.dismissReturnTrigger(null, out[0].key, NOW);
  state = rr.dismissReturnTrigger(state, out[1].key, NOW);
  assert.equal(rr.returnTriggers(state, [packet()], NOW).length, 0);
  const more = packet();
  more.items[1].outcome = "answered";
  out = rr.returnTriggers(state, [more], NOW);
  assert.deepEqual(out.map((t) => t.kind), ["parked_answered"]);
  assert.equal(out[0].count, 2);
});

test("recap saved this visit waits for the next visit", () => {
  const fresh = packet({ created_at: NOW - 1000 });
  const gated = rr.returnTriggers(null, [fresh], NOW,
    { returnedBefore: NOW - 5000 });
  assert.deepEqual(gated.map((t) => t.kind), ["parked_answered"]);
  const later = rr.returnTriggers(null, [fresh], NOW + DAY,
    { returnedBefore: NOW + DAY - 1000 });
  assert.ok(later.some((t) => t.kind === "recap_ready"));
});

function members(ratings, over) {
  return { me: { admitted: true, profileUuid: "me",
      name: "Jason", share: { audience: "group" },
      ratings: { a: 1 } },
    p: Object.assign({ admitted: true, profileUuid: "u1",
      name: "Shel", share: { audience: "group" },
      ratings: ratings }, over || {}) };
}

test("partner rated: baseline first, growth triggers, count only", () => {
  let s = rr.observePartnerRatings(null,
    members({ a: 1, b: 2 }), "me", "client", "ROOM1", NOW);
  assert.equal(s.triggers.length, 0); /* first sight: no claim */
  s = rr.observePartnerRatings(s,
    members({ a: 1, b: 2, c: 3, d: null }),
    "me", "client", "ROOM1", NOW + DAY);
  assert.equal(s.triggers.length, 1);
  assert.equal(s.triggers[0].kind, "partner_rated");
  assert.equal(s.triggers[0].newCount, 1);
  assert.equal(s.triggers[0].name, "Shel");
  /* No topic names or values anywhere in the stored state. */
  assert.ok(!JSON.stringify(s).includes('"c"'));
  /* Idempotent re-render; withdraw + re-share never re-fires. */
  s = rr.observePartnerRatings(s,
    members({ a: 1 }), "me", "client", "ROOM1", NOW + 2 * DAY);
  s = rr.observePartnerRatings(s,
    members({ a: 1, b: 2, c: 3 }),
    "me", "client", "ROOM1", NOW + 3 * DAY);
  assert.equal(s.triggers[0].newCount, 1);
  /* Dismissal keeps the high-water baseline. */
  s = rr.dismissReturnTrigger(s, s.triggers[0].key, NOW + 3 * DAY);
  assert.equal(rr.returnTriggers(s, [], NOW + 3 * DAY).length, 0);
  s = rr.observePartnerRatings(s,
    members({ a: 1, b: 2, c: 3, e: 1 }),
    "me", "client", "ROOM1", NOW + 4 * DAY);
  assert.equal(s.triggers[0].newCount, 1); /* only the new one */
});

test("partner rated: consent gates and revocation purge", () => {
  /* Private, veiled, unshared, console, waiting: never seen. */
  for (const over of [
      { share: { audience: "private" } },
      { share: { audience: "host" } }, /* I am not host */
      { veil: true }, { consoleOnly: true },
      { admitted: false }, { profileUuid: null }]) {
    const s = rr.observePartnerRatings(null,
      members({ a: 1 }, over), "me", "client", "R", NOW);
    assert.deepEqual(Object.keys(s.baselines), []);
  }
  /* Host audience counts when I am host. */
  let s = rr.observePartnerRatings(null,
    members({ a: 1 }, { share: { audience: "host" } }),
    "me", "host", "R", NOW);
  assert.equal(Object.keys(s.baselines).length, 1);
  /* Witnessed revocation purges baseline and trigger. */
  s = rr.observePartnerRatings(s,
    members({ a: 1, b: 1 }, { share: { audience: "host" } }),
    "me", "host", "R", NOW + DAY);
  assert.equal(s.triggers.length, 1);
  s = rr.observePartnerRatings(s,
    members({ a: 1, b: 1 }, { share: { audience: "private" } }),
    "me", "host", "R", NOW + 2 * DAY);
  assert.deepEqual(Object.keys(s.baselines), []);
  assert.equal(s.triggers.length, 0);
  /* Trigger expires on its own. */
  let s2 = rr.observePartnerRatings(null,
    members({ a: 1 }), "me", "client", "R", NOW);
  s2 = rr.observePartnerRatings(s2,
    members({ a: 1, b: 1 }), "me", "client", "R", NOW);
  assert.equal(rr.returnTriggers(s2, [], NOW + 15 * DAY).length, 0);
});

test("surface wiring: Session pull-only, picker clean, no begging", () => {
  const src = fs.readFileSync(
    "app/js/modules/10h61-recent-rooms.js", "utf8");
  assert.ok(src.includes("Since last time"));
  assert.ok(src.includes("no reminders"));
  assert.ok(src.includes("data-return-dismiss"));
  assert.ok(src.includes("sx_carryover_by_people_v1"));
  assert.ok(!/Notification|requestPermission|serviceWorker|fetch\(/
    .test(src));
  assert.ok(!/miss you|don't forget|waiting for you!/i.test(src));
  const picker = fs.readFileSync(
    "app/js/view-nav/03-skin-menu.js", "utf8");
  assert.ok(!picker.includes("return-trigger")
    && !picker.includes("Since last time"));
  const conv = fs.readFileSync(
    "app/js/modules/10j-convergence.js", "utf8");
  assert.ok(conv.includes("A date is optional"));
  assert.ok(conv.includes("waiting"));
});
