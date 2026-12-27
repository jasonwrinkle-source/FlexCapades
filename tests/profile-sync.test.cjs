/* Same-profile sync across enrolled devices (2026-12-19).
   Run: node tests/profile-sync.test.cjs */
"use strict";
const assert = require("node:assert");
const fs = require("node:fs");
const room = require("../app/js/modules/10h-sentinel-room.js");

// Descendant change applies (newest along the chain wins).
let m = room.mergeSyncEntries(
  { t1: { a: 10 } }, { t1: { ts: 100, prevTs: 0 } },
  [{ topicId: "t1", rating: { a: 40 }, ts: 200, prevTs: 100 }]);
assert.deepStrictEqual(m.applied, ["t1"]);
assert.strictEqual(m.ratings.t1.a, 40);
assert.strictEqual(m.conflicts.length, 0);

// New topic from other device applies; tombstone deletes.
m = room.mergeSyncEntries(
  { t1: { a: 10 } }, { t1: { ts: 100, prevTs: 0 } },
  [{ topicId: "t2", rating: { b: -5 }, ts: 150, prevTs: 0 },
   { topicId: "t1", rating: null, ts: 300, prevTs: 100 }]);
assert.strictEqual(m.ratings.t2.b, -5);
assert.strictEqual(m.ratings.t1, undefined);

// Both moved from same base = conflict, local kept, never averaged.
m = room.mergeSyncEntries(
  { t1: { a: 10 } }, { t1: { ts: 200, prevTs: 100 } },
  [{ topicId: "t1", rating: { a: 90 }, ts: 210, prevTs: 100 }]);
assert.strictEqual(m.applied.length, 0);
assert.strictEqual(m.conflicts.length, 1);
assert.strictEqual(m.ratings.t1.a, 10);
assert.strictEqual(m.conflicts[0].remote.a, 90);

// Stale entry behind local descendant is ignored.
m = room.mergeSyncEntries(
  { t1: { a: 10 } }, { t1: { ts: 300, prevTs: 200 } },
  [{ topicId: "t1", rating: { a: 90 }, ts: 200, prevTs: 100 }]);
assert.strictEqual(m.applied.length, 0);
assert.strictEqual(m.conflicts.length, 0);
assert.strictEqual(m.ratings.t1.a, 10);

// Identical values converge meta without conflict.
m = room.mergeSyncEntries(
  { t1: { a: 10 } }, { t1: { ts: 100, prevTs: 0 } },
  [{ topicId: "t1", rating: { a: 10 }, ts: 200, prevTs: 100 }]);
assert.strictEqual(m.conflicts.length, 0);
assert.strictEqual(m.meta.t1.ts, 200);

// Entries carry tombstones for deleted topics.
const entries = room.syncEntriesFor({ t1: { a: 1 } },
  { t1: { ts: 5, prevTs: 0 }, t2: { ts: 9, prevTs: 5 } });
assert.strictEqual(entries.length, 2);
assert.strictEqual(entries.find(e => e.topicId === "t2").rating, null);

// Source contract: pairwise-sealed kind, enrolled-only accept,
// conflict surface with keep/take, exchange on enroll/admit.
const { roomSource } = require("./helpers/family-source.cjs");
const src = roomSource();
assert.match(src, /"profile-sync"\]\.includes\(kind\)/);
assert.match(src, /m\.authority !== "enrolled" \|\|\s*\n?\s*m\.profileUuid !== uuid/);
assert.match(src, /data-room-sync-keep/);
assert.match(src, /data-room-sync-take/);
assert.match(src, /exchangeProfileSync\(this, id\)/);
assert.match(src, /enrolled devices sync as one profile/);
console.log("profile-sync tests pass");
