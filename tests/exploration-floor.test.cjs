// Exploration continuity + mode hierarchy + tap-to-talk floor
// (2026-12-16, owner rulings): no profile / blank / single-rating /
// rich profile are one exploration journey; Form (Discussion/Story)
// sits beside Mode (Co-explore the map / Explore each other) with
// Cross / Straight / Circle Minus subordinate to Explore each
// other; pre-existing ratings influence the default mode and the
// route. Floor: tap request, seize when free, queue when held,
// release passes automatically; host arbitrates, facilitator reads
// floor state from room_status.
const test = require("node:test");
const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
const vm = require("node:vm");

const read = (p) => readFileSync(p, "utf8");
const CORE = read("app/js/modules/05b0b-prompt-core.js");
const HTML = read("app/html/03-views.html");
const COMPAT = read("app/js/modules/05-compatibility.js");
const SCRIBE = read("app/js/modules/05b-scribe.js");
const PROMPTS = read("app/js/modules/05b2-scribe-prompts.js");
const SETTER = read("app/js/modules/05d-scene-setter.js");
const ROOM = read("app/js/modules/10h-sentinel-room.js");
const RELAY = read("site-tree/public_html/hosted/api/relay.php");
const MCP = read("site-tree/public_html/mcp/lib.php");
const MCP_PHP = read("site-tree/public_html/mcp/mcp.php");

function loadCore() {
    const window = { SX: { SX_ACTIVE_SKIN: "questcapades", sxErrLog: () => {} } };
    const ctx = vm.createContext({ window, console });
    vm.runInContext(CORE, ctx);
    return window.SX;
}

test("pre-existing ratings influence the default mode", () => {
    const SX = loadCore();
    const d = SX.sxExplorationDefaultMode;
    assert.equal(d([]), "co_explore", "no profile");
    assert.equal(d([0]), "co_explore", "blank profile");
    assert.equal(d([1]), "co_explore", "single rating");
    assert.equal(d([40]), "co_explore", "one rich profile still has no counterpart");
    assert.equal(d([1, 1]), "co_explore", "both sparse");
    assert.equal(d([40, 1]), "co_explore", "anyone sparse co-explores");
    assert.equal(d([3, 3]), "explore_each_other", "both carry positions");
    assert.equal(d([30, 25, 40]), "explore_each_other");
});

test("continuity instruction: one journey, operations only relational", () => {
    const SX = loadCore();
    const co = SX.sxExplorationContinuityInstruction({ operation: "exploration", mode: "co_explore" });
    assert.match(co, /same explorer whether no profile is loaded/);
    assert.match(co, /single rating/);
    assert.match(co, /never a boundary/);
    assert.match(co, /missing rating means no position yet, never neutral/);
    assert.match(co, /Mode: Co-explore the map/);
    assert.match(co, /do not force similarity, common-ground, or difference/);
    assert.match(co, /never a substitute counterpart/);
    const rel = SX.sxExplorationContinuityInstruction({ operation: "minus", mode: "explore_each_other" });
    assert.match(rel, /Mode: Explore each other, operation minus/);
    assert.match(rel, /Circle Minus \(⊖\) difference as a measure for indaba/);
});

test("control hierarchy: Form beside Mode, operations subordinate", () => {
    assert.match(HTML, /name="scribeForm" value="discussion"/);
    assert.match(HTML, /name="scribeMode" value="co_explore"/);
    assert.match(HTML, /name="scribeMode" value="explore_each_other"/);
    assert.match(HTML, /Co-explore the map/);
    assert.match(HTML, /Explore each other/);
    assert.match(HTML, /Operation — under Explore each other/);
    assert.match(HTML, /name="setterMode" value="co_explore"/);
    assert.match(HTML, /name="setterMode" value="explore_each_other"/);
    // Mode radios live inside the Form fieldset, beside Discussion/Story.
    const formStart = HTML.indexOf('id="scribeFormField"');
    const modeAt = HTML.indexOf('name="scribeMode"');
    const opAt = HTML.indexOf('id="scribeOperationField"');
    assert.ok(formStart < modeAt && modeAt < opAt, "mode beside form, before operations");
});

test("Scribe sync: sparse defaults co-explore, operations gated", () => {
    assert.match(COMPAT, /sxExplorationDefaultMode\(sxScribeRatingCounts\(voiceIds\)\)/);
    assert.match(COMPAT, /if \(voiceCount < 2\) mode = "co_explore"/);
    assert.match(COMPAT, /r\.disabled = Boolean\(handoffOp\) \|\| \(r\.value === "explore_each_other" && voiceCount < 2\)/);
    assert.match(COMPAT, /const opsActive = mode === "explore_each_other" && voiceCount >= 2/);
    assert.match(COMPAT, /scribeOperation = "exploration"/);
});

test("sparse Scribe carries into the room with exploration doorways", () => {
    assert.doesNotMatch(SCRIBE, /if \(ids\.length < 2\) return null;\s*\n\s*const raw = sxScribeMatchData/);
    assert.match(SCRIBE, /if \(!ids\.length\) \{/); // zero-cast with built prompt/brief carries; bare zero-cast returns null below
    assert.match(SCRIBE, /zeroDoorwayIds/);
    assert.match(SCRIBE, /explorationDoorway: true/);
    assert.match(SCRIBE, /topics\.length < 8/);
    assert.match(SCRIBE, /mode: mode, topicIds/);
    assert.match(SCRIBE, /CO-EXPLORE THE MAP — no profile loaded yet/);
    assert.match(SCRIBE, /var operation = "exploration";/);
    assert.match(PROMPTS, /sxExplorationContinuityInstruction\(\{ operation: scribeOperation/);
    assert.match(PROMPTS, /selected topics are doorways/);
});

test("Setter mode defaults from ratings; exploration plan format", () => {
    assert.match(SETTER, /if \(ids\.length < 2\) return "exploration";/);
    assert.match(SETTER, /sxExplorationDefaultMode\(sxSetterRatingCounts\(ids\)\)/);
    assert.match(SETTER, /SX_EXPLORATION_PLAN_FORMAT/);
    assert.match(SETTER, /exploration: SX_EXPLORATION_PLAN_FORMAT/);
    assert.match(SETTER, /Mode: \$\{d\.mode === "explore_each_other"/);
});

test("room agenda carries mode; archetypes are material, not cast", () => {
    assert.match(ROOM, /mode: raw\.mode \|\| \(\(raw\.operation && raw\.operation !== "exploration"\)/);
    assert.match(ROOM, /materialIds = uniq\(materialIds\.concat\(mt\.archetypeIds/);
    assert.doesNotMatch(ROOM, /castIds = uniq\(castIds\.concat\(mt\.archetypeIds/);
    assert.match(ROOM, /sxExplorationContinuityInstruction\(\{ operation: promptOperation, mode: promptMode \}\)/);
    assert.match(ROOM, /agenda above is doorways into the encounter/);
});

// Floor arbitration is pure: extract and run it.
function loadFloor() {
    const start = ROOM.indexOf("var FLOOR_IDLE_MS");
    const end = ROOM.indexOf("function floorPersonFor");
    assert.ok(start >= 0 && end > start);
    const ctx = vm.createContext({ console });
    vm.runInContext(ROOM.slice(start, end) +
        "\nthis.__floor = { applyFloorAction, normalizeFloorState, FLOOR_IDLE_MS };", ctx);
    return ctx.__floor;
}
const person = (id, anonymous) => ({ id, name: anonymous ? "a participant" : id, anonymous: !!anonymous });

test("floor: tap seizes a free floor, queues when held, release auto-grants", () => {
    const { applyFloorAction } = loadFloor();
    let st = { holder: null, queue: [], seq: 0 };
    st = applyFloorAction(st, "request", person("a"), { now: 1000 });
    assert.equal(st.holder.id, "a", "free floor seized at once");
    st = applyFloorAction(st, "request", person("b"), { now: 2000 });
    st = applyFloorAction(st, "request", person("c"), { now: 3000 });
    assert.deepEqual(st.queue.map((q) => q.id), ["b", "c"]);
    st = applyFloorAction(st, "request", person("b"), { now: 4000 });
    assert.deepEqual(st.queue.map((q) => q.id), ["b", "c"],
        "duplicate tap does not re-queue");
    st = applyFloorAction(st, "release", person("a"), { now: 5000 });
    assert.equal(st.holder.id, "b", "next granted automatically");
    assert.deepEqual(st.queue.map((q) => q.id), ["c"]);
    st = applyFloorAction(st, "cancel", person("c"), { now: 6000 });
    assert.deepEqual(st.queue, []);
    st = applyFloorAction(st, "release", person("b"), { now: 7000 });
    assert.equal(st.holder, null, "floor opens");
});

test("floor: host seize displaces to front; leave/timeout auto-release; Veiled anonymous", () => {
    const { applyFloorAction, FLOOR_IDLE_MS } = loadFloor();
    let st = { holder: null, queue: [], seq: 0 };
    st = applyFloorAction(st, "request", person("veil1", true), { now: 0 });
    assert.equal(st.holder.name, "a participant");
    assert.equal(st.holder.anonymous, true);
    st = applyFloorAction(st, "request", person("b"), { now: 1 });
    st = applyFloorAction(st, "seize", person("host"), { now: 2, hostOverride: true });
    assert.equal(st.holder.id, "host");
    assert.deepEqual(st.queue.map((q) => q.id), ["veil1", "b"],
        "displaced holder returns to front");
    st = applyFloorAction(st, "seize", person("b"), { now: 3 });
    assert.equal(st.holder.id, "host", "non-host seize refused");
    st = applyFloorAction(st, "leave", person("host"), { now: 4 });
    assert.equal(st.holder.id, "veil1", "leave auto-grants next");
    st = applyFloorAction(st, "timeout", null, { now: 4 + FLOOR_IDLE_MS + 1 });
    assert.equal(st.holder.id, "b", "idle holder auto-releases to next");
    const seq = st.seq;
    st = applyFloorAction(st, "release", person("nobody"), { now: 999999 });
    assert.equal(st.seq, seq, "no-op release does not bump seq");
});

test("floor wiring: relay kind, host arbitration, MCP forward, protocol", () => {
    assert.match(RELAY, /'floor'/);
    assert.match(ROOM, /case "floor":/);
    assert.match(ROOM, /handleFloorIntent\(String\(msg\.action/);
    assert.match(ROOM, /action: "host_floor"/);
    assert.match(ROOM, /data-room-floor-request/);
    assert.match(ROOM, /data-room-floor-release/);
    assert.match(ROOM, /SPEAKER IDENTIFICATION \(tap-to-floor\) — tapping identifies who is speaking; it is not seizure, permission, or a gag/);
    assert.match(ROOM, /check room_status\.floor/);
    assert.match(MCP, /host_floor/);
    assert.match(MCP, /'floor' => \$room\['floor'\]/);
});

test("room_status text and structuredContent carry participants + speaker", () => {
    assert.match(ROOM, /buildParticipantsSnapshot/);
    assert.match(ROOM, /participants: buildParticipantsSnapshot\(s\)/);
    assert.match(ROOM, /forwardFloorToMcp\(true\)/);
    assert.match(MCP_PHP, /Participants: host /);
    assert.match(MCP_PHP, /Current speaker: /);
    assert.match(MCP_PHP, /identification queue: /);
});
