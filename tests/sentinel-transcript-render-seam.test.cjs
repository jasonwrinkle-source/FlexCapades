"use strict";
/* Phase 3 UI render seam (Transcript panel, 2026-12-22):
   interspersed feed entries + scoped feed html in
   10h17-sentinel-transcript-render.js. */
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const mod = require("../app/js/modules/10h17-sentinel-transcript-render.js");

function makeApi(log) {
  return mod.create({
    esc: (t) => String(t),
    facilitatorBridgeState: () => ({ log: log || [
      { at: 2000, text: "facilitator line", state: "played",
        playedChunks: 1, chunks: 1, history: [] } ] })
  });
}
const session = () => ({
  comments: [{ at: 1000, name: "Guest", source: "typed",
    text: "typed comment", anonymous: false, forwarded: true }],
  myPrivateAsks: [{ at: 3000, text: "private q", answer: "private a" }],
  roomMessages: [{ at: 4000, name: "Guest", text: "room hi" }],
  whispers: [{ at: 5000, from: "seat-2", name: "Guest",
    text: "private word" }],
  myFlowQuestions: [{ id: "q1", at: 6000, status: "parked",
    audience: "group", name: "Guest", text: "parked q" }]
});

test("transcript seam: entries time-ordered, threads keyed", () => {
  const entries = makeApi().transcriptFeedEntries(session());
  assert.deepEqual(entries.map((e) => e.text),
    ["typed comment", "facilitator line", "private q",
     "private a", "room hi", "private word", "parked q"]);
  assert.equal(entries[0].thread, "__host_facilitator__");
  assert.equal(entries[2].thread, "__steward__");
  assert.equal(entries[5].thread, "seat-2");
  assert.equal(entries[6].thread, "__park__");
});

test("transcript seam: scope filters Steward-alone/private out", () => {
  const api = makeApi();
  const all = api.transcriptFeedHtml(session(), "message");
  assert.match(all, /private q/);
  const moment = api.transcriptFeedHtml(session(), "moment");
  assert.doesNotMatch(moment, /private q|private word/);
  assert.match(moment, /typed comment/);
  const decision = api.transcriptFeedHtml(session(), "decision");
  assert.doesNotMatch(decision, /typed comment|private/);
  assert.match(decision, /facilitator line/);
  assert.match(decision, /room hi/);
});

test("transcript seam: thread scope + empty state", () => {
  const api = makeApi();
  const steward = api.transcriptFeedHtml(
    session(), "message", "__steward__");
  assert.match(steward, /private q/);
  assert.doesNotMatch(steward, /room hi/);
  assert.match(makeApi([]).transcriptFeedHtml({}, "message"),
    /Nothing yet/);
});

test("transcript seam: bundle order x2; body moved from room", () => {
  const build = fs.readFileSync("app/data/build-bundle.py", "utf8");
  assert.equal((build.match(
    /10h17-sentinel-transcript-render\.js/g) || []).length, 2);
  assert.ok(build.indexOf("10h17-sentinel-transcript-render.js") <
            build.indexOf("10h-sentinel-room.js"));
  const roomSrc = ["10h56-sentinel-wiring-a.js", "10h57-sentinel-wiring-b.js",
    "10h58-sentinel-wiring-c.js", "10h59-sentinel-wiring-d.js",
    "10h60-sentinel-export-api.js", "10h-sentinel-room.js"]
    .map((f) => fs.readFileSync("app/js/modules/" + f, "utf8"))
    .join("\n");
  assert.ok(!/function transcriptFeedEntries\(/.test(roomSrc));
  assert.ok(!/function transcriptFeedHtml\(/.test(roomSrc));
  assert.match(roomSrc, /transcriptFeedHtml: transcriptFeedHtml/);
});
