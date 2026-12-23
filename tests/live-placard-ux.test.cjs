// Live placard UX (Jason 2026-12-19): local review swipe deck,
// one reasons popover per distinct pole, single-pole vertical track.
"use strict";
const assert = require("node:assert/strict");
const { roomSource } = require("./helpers/family-source.cjs");
const { readFileSync } = require("node:fs");
const vm = require("node:vm");
const room = require("../app/js/modules/10h-sentinel-room.js");

// --- Local review deck: historical + live + proposed/agenda ---
const s = new room.Session("client");
s.questions = [{ id: "xqu0001" }, { id: "xqu0002" }, { id: "xqu0003" }];
s.proposedTopics = { "local:prop1": { id: "local:prop1", name: "Proposed" } };
s.ghostProposals = { xqu0001: { topicId: "xqu0001", adjusted: { raw: {}, detail: {} } } };
let posts = 0;
s.post = () => { posts++; return Promise.resolve(); };
s.applyFocus({ topicId: "xqu0001", seq: 1 });
s.applyFocus({ topicId: "xqu0002", seq: 2 });
assert.deepEqual(room.reviewDeck(s), ["xqu0001", "xqu0002", "xqu0003", "local:prop1"],
  "deck = history, live, agenda, proposed, deduped");
assert.equal(room.displayedTopicId(s), "xqu0002", "starts live");
// Swipe back to historical placard: local only.
assert.equal(room.stepLocalReview(s, -1), "xqu0001");
assert.equal(s.focus.topicId, "xqu0002", "review never changes room focus");
assert.equal(posts, 0, "review never broadcasts");
// Ghost on reviewed topic survives navigation (review time allowed).
assert.ok(s.ghostProposals.xqu0001.adjusted, "pending adjusted ghost preserved in review");
assert.equal(room.stepLocalReview(s, 1), "xqu0002");
assert.equal(s.localReviewTopicId, null, "stepping onto live topic clears review");
// Review proposed, then live transition returns everyone to live.
room.setLocalReview(s, "local:prop1");
assert.equal(room.displayedTopicId(s), "local:prop1");
s.applyFocus({ topicId: "xqu0003", seq: 3 });
assert.equal(room.displayedTopicId(s), "xqu0003", "live transition returns to new live topic");
assert.equal(s.localReviewTopicId, null);
assert.ok(s.ghostProposals.xqu0001, "ghost still preserved after live transition");
// Same-focus resend does not yank a reviewer back.
room.setLocalReview(s, "xqu0001");
s.applyFocus({ topicId: "xqu0003", seq: 3 });
assert.equal(room.displayedTopicId(s), "xqu0001", "same live focus resend keeps review");
// Return to Live + nav html.
const nav = room.reviewNavHtml(s, "xqu0001");
assert.match(nav, /data-room-review-live[^>]*aria-label="Return to Live"[^>]*>(<span[^>]*><\/span>)?Return</); // morphing fixed-width slot (Jason, 2026-12-21)
assert.match(nav, /Reviewing locally/);
room.setLocalReview(s, null);
assert.equal(room.displayedTopicId(s), "xqu0003", "Return to Live");

// --- Widget: monopole is single, vertical, one This Appeals ---
const wsrc = readFileSync("site-tree/public_html/widgets/placard-widget.js", "utf8");
const wcss = readFileSync("site-tree/public_html/widgets/placard-widget.css", "utf8");
const ctx = { window: {}, console };
vm.createContext(ctx);
vm.runInContext(wsrc, ctx);
const W = ctx.window.SXPlacardWidget;
assert.equal(W.shapeOf({ widget: "monopole-slider", type: "single",
  poles: [{ key: "ruthless-skepticism", label: "Ruthless Skepticism" }] }), "single",
  "monopole single-pole renders as single, not three slider labels");
assert.equal(W.shapeOf({ type: "single", poles: [] }), "single");
assert.match(wsrc, /pw-single-vertical/, "vertical single layout class");
assert.match(wcss, /\.pw-single-vertical \.pw-xs-track\{[^}]*width:10px[^}]*linear-gradient\(180deg,var\(--green-deep\),var\(--curious\),var\(--red-deep\)\)/,
  "vertical gradient track, green top to red bottom (2026-12-20 cross slider)");
assert.match(wsrc, /basePx: 21/, "pucks base-offset either side of the vertical");
assert.match(wcss, /data-dir=receptivity\] \.pw-xs-puck\{width:44px;height:44px\}/,
  "ring receptivity puck larger, tap floor kept");
assert.match(wsrc, /data-tip-name="This Appeals"/, "one This Appeals popover");
assert.ok(!wsrc.includes("seenTipPoles"),
  "every pole label incl. triangle corners keeps tip wiring (2026-12-19 live bug: stripped corners slung the puck)");
assert.match(wsrc, /aria-orientation", "vertical"/);
assert.match(wsrc, /Unrated\. Drag up the vertical track/, "unrated state preserved, missing is no position");
// Independent flanks: receptivity seed never inherits advocacy.
const host = readFileSync("app/js/modules/03f0-canonical-widget-host.js", "utf8");
assert.ok(!host.includes('crossSeed(recBag, "receive", "receiveIntensity") || a'),
  "single receptivity does not inherit advocacy seed");
assert.match(host, /Named sole pole \(monopole\)/, "named sole pole seeds from its pole key");

// --- Sentinel source guards ---
const roomSrc = roomSource(); // seam 3: agenda/focus moved out
assert.ok(!roomSrc.includes(">All Reasons<"), "All Reasons cut (Jason 2026-12-19)");
assert.match(roomSrc, /data-room-review-deck/, "swipe deck surface");
assert.match(roomSrc, /touchstart/, "mobile swipe wired");
assert.match(roomSrc, /One group per distinct pole/, "reason groups deduped per pole");
assert.ok(!/data-room-mcp-copy style=/.test(roomSrc), "Copy prompt normal-sized, not full-width oversized");
assert.ok(!/data-room-breakout-copy style="[^"]*width:100%/.test(roomSrc), "subgroup copy normal-sized");
assert.match(roomSrc, /data-room-mcp-copy[^>]*>Copy facilitator prompt</, "facilitator copy button says what it copies (Jason 2026-12-22)");
console.log("live-placard-ux ok");
