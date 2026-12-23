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

test("transcript seam: consecutive duplicate loop collapses", () => {
  const s = session();
  s.roomMessages = [
    { at: 4000, name: "Guest", text: "same line" },
    { at: 4001, name: "Guest", text: "same line" },
    { at: 4002, name: "Guest", text: "same line" },
    { at: 4003, name: "Guest", text: "other" },
    { at: 4004, name: "Guest", text: "same line" }];
  const texts = makeApi([]).transcriptFeedEntries(s)
    .map((e) => e.text);
  assert.equal(texts.filter((t) => t === "same line").length, 2);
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


test("transcript seam: facilitator near-duplicate echo collapses, longer kept", () => {
  const s = session();
  s._typedGroupAnswers = [{ id: "a1", at: 5000,
    text: "That sounds like a real turning point for you." }];
  s.roomMessages = [
    { at: 5001, name: "Facilitator", facilitator: true,
      text: "That sounds like a genuine turning point for you tonight." },
    { at: 5002, name: "Guest", text: "hmm" }];
  const texts = makeApi([]).transcriptFeedEntries(s)
    .filter((e) => e.who === "Facilitator")
    .map((e) => e.text);
  assert.equal(texts.length, 1);
});

test("transcript seam: unknown stamp last, stable equal stamps", () => {
  const s = { roomMessages: [
    { at: 1766500005000, name: "Guest", text: "first at five" },
    { name: "Facilitator", facilitator: true,
      text: "no stamp line" },
    { at: 1766500005000, name: "Guest", text: "second at five" },
    { at: 1766500004000, name: "Guest", text: "earlier" }] };
  const texts = makeApi([]).transcriptFeedEntries(s)
    .map((e) => e.text);
  assert.deepEqual(texts, ["earlier", "first at five",
    "second at five", "no stamp line"]);
});

test("transcript seam: Discord-voice echo of facilitator suppressed", () => {
  const s = { roomMessages: [
    { at: 1766500005000, name: "Facilitator", facilitator: true,
      text: "That sounds like a real turning point for you." },
    { at: 1766500006000, name: "Jason", voice: true,
      text: "sounds like a real turning point" },
    { at: 1766500007000, name: "Jason", voice: true,
      text: "what about orange dice tonight" }] };
  const texts = makeApi([]).transcriptFeedEntries(s)
    .map((e) => e.text);
  assert.equal(texts.length, 2);
  assert.match(texts[1], /orange dice/);
});

test("transcript seam: longer final keeps its own time slot", () => {
  const s = { roomMessages: [
    { at: 1766500005000, name: "Facilitator", facilitator: true,
      text: "That sounds like a real turning point." },
    { at: 1766500006000, name: "Jason", voice: true,
      text: "hmm wait" },
    { at: 1766500007000, name: "Facilitator", facilitator: true,
      text: "That sounds like a real turning point for you tonight." }] };
  const texts = makeApi([]).transcriptFeedEntries(s)
    .map((e) => e.text);
  assert.deepEqual(texts, ["hmm wait",
    "That sounds like a real turning point for you tonight."]);
});

test("transcript: worker fragments inside typed final collapse", () => {
  // Live 15:52: worker partials "being a better player?" /
  // "Take your time..." / "Stepping behind..." each showed
  // beside the typed final containing them all.
  const api = makeApi([]);
  const full = "What does GMing teach you about being a " +
    "better player? Take your time, Jason. Stepping " +
    "behind the " +
    "screen often shows you just how much work goes into " +
    "pacing the world. Does knowing the prep burden make " +
    "you play differently?";
  const s = { comments: [], myPrivateAsks: [],
    roomMessages: [], whispers: [], myFlowQuestions: [],
    _workerFacilitatorLines: [
      { id: "w1", at: 1700000000000, text: "being a better player?" },
      { id: "w2", at: 1700000001000, text: "Take your time, Jason." },
      { id: "w3", at: 1700000001000,
        text: "Stepping behind the screen often shows you " +
          "just how much work goes into pacing the world." } ],
    _typedGroupAnswers: [{ id: "t1", at: 1700000001000, text: full }] };
  const entries = api.transcriptFeedEntries(s);
  assert.deepEqual(entries.map((e) => e.text), [full]);
});
