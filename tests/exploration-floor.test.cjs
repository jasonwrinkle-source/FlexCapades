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
const COMPAT = (read("app/js/modules/05-compat-a-scribe-dialog.js") + read("app/js/modules/05-compat-b-export-share.js"));
const SCRIBE = (read("app/js/modules/05ba-scribe-cast-match.js") + read("app/js/modules/05bb-scribe-match-data.js") + read("app/js/modules/05bc-scribe-prompt-dialog.js"));
const PROMPTS = (read("app/js/modules/05b2a-scribe-pole-encounter-text.js") + read("app/js/modules/05b2b-scribe-composers-match-data.js") + read("app/js/modules/05b2c-scribe-research-finishers.js"));
const SETTER = (read("app/js/modules/05da-setter-plan.js") + read("app/js/modules/05db-operation-stance.js") + read("app/js/modules/05dc-zero-profile-setter.js") + read("app/js/modules/05dd-steward-prompt.js"));
const ROOM = read("app/js/modules/10h-sentinel-room.js") +
  read("app/js/modules/10h52-sentinel-floor-actions.js") +
  read("app/js/modules/10h45-sentinel-voice-nudge-counters.js") +
  read("app/js/modules/10h35-sentinel-prompt-text.js") +
  read("app/js/modules/10h38-sentinel-session.js") +
  read("app/js/modules/10h39-sentinel-collect-agenda.js") +
  read("app/js/modules/10h41-sentinel-wire.js") +
  read("app/js/modules/10h43-sentinel-mcp-binding.js") +
  read("app/js/modules/10h22-sentinel-floor-render.js") +
  (read("app/js/modules/10h2a-sentinel-agenda-core.js") + read("app/js/modules/10h2b-sentinel-agenda-markers.js") + read("app/js/modules/10h2d-sentinel-agenda-preview.js") + read("app/js/modules/10h2c-sentinel-agenda-suggested.js") + read("app/js/modules/10h2e-sentinel-agenda-protocol-config.js") + read("app/js/modules/10h2-sentinel-agenda.js")); // seam 3: agenda/focus moved out
const RELAY = read("site-tree/public_html/hosted/api/relay.php");
/* Phase 2 slice D: lib.php seams (oauth/rooms/ratings) read as one. */
const MCP = read("site-tree/public_html/mcp-server/lib.php")
    + "\n" + read("site-tree/public_html/mcp-server/lib-oauth.php")
    + "\n" + read("site-tree/public_html/mcp-server/lib-rooms.php")
    + "\n" + read("site-tree/public_html/mcp-server/lib-rooms-setup.php")
    + "\n" + read("site-tree/public_html/mcp-server/lib-rooms-sync.php")
    + "\n" + read("site-tree/public_html/mcp-server/lib-rooms-host.php")
    + "\n" + read("site-tree/public_html/mcp-server/lib-ratings.php");
let MCP_PHP = read("site-tree/public_html/mcp-server/mcp.php");
MCP_PHP += "\n" + read("site-tree/public_html/mcp-server/mcp-helpers-lib.php");
MCP_PHP += "\n" + read("site-tree/public_html/mcp-server/mcp-room-tools-lib.php");
MCP_PHP += "\n" + read("site-tree/public_html/mcp-server/mcp-record-tools-lib.php");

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

test("control hierarchy: Form in Scribe, operation pulldown at chips", () => {
    assert.match(HTML, /name="scribeForm" value="discussion"/);
    // Duplicate Scribe Mode/Operation controls removed 2026-12-18:
    // operation choice is forced through Setter.
    assert.doesNotMatch(HTML, /name="scribeMode"/);
    assert.doesNotMatch(HTML, /name="scribeOperation"/);
    assert.doesNotMatch(HTML, /id="scribeOperationField"/);
    // Operation is a pulldown prefix left of the chips in Setter
    // and Scribe (2026-12-18); no radio fieldsets anywhere.
    assert.doesNotMatch(HTML, /name="setterMode"/);
    assert.doesNotMatch(HTML, /name="setterOperation"/);
    assert.doesNotMatch(HTML, /id="setterOperationField"/);
    const CAST = (read("app/js/modules/10g0-cast-builder-group-builder.js") + read("app/js/modules/10g-cast-builder-evaluate.js"));
    assert.match(CAST, /data-operation-pulldown/);
    assert.match(CAST, /sxSetOperationFor\(ids, sel\.value\)/);
    assert.ok(CAST.indexOf("data-operation-pulldown") < CAST.indexOf("sx-profile-chip-add"),
        "operation pulldown is prefix, + stays right");
});

test("Scribe sync: operation inherited from Setter, sparse co-explores", () => {
    assert.match(COMPAT, /sxSetterOperationFor\(voiceIds\)/);
    assert.match(COMPAT, /if \(voiceIds\.length < 2\) op = "exploration"/);
    assert.match(COMPAT, /scribeOperation = op/);
    assert.match(SETTER, /sxSetterOperationFor = function\(ids\)/);
    assert.match(SETTER, /sxExplorationDefaultMode\(sxSetterRatingCounts\(ids\)\)/);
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
    const FLOOR_SRC = read("app/js/modules/10h52-sentinel-floor-actions.js");
    const start = FLOOR_SRC.indexOf("var FLOOR_IDLE_MS");
    const end = FLOOR_SRC.indexOf("function floorPersonFor");
    assert.ok(start >= 0 && end > start);
    const ctx = vm.createContext({ console });
    vm.runInContext(FLOOR_SRC.slice(start, end) +
        "\nthis.__floor = { applyFloorAction, normalizeFloorState, FLOOR_IDLE_MS };", ctx);
    return ctx.__floor;
}
const person = (id, anonymous) => ({ id, name: anonymous ? "a participant" : id, anonymous: !!anonymous });

test("floor: hold toggle — claim steals, release clears, legacy tap toggles", () => {
    const { applyFloorAction, FLOOR_IDLE_MS } = loadFloor();
    let st = { holder: null, queue: [], seq: 0 };
    st = applyFloorAction(st, "claim", person("a"), { now: 1000 });
    assert.equal(st.holder.id, "a", "press claims");
    st = applyFloorAction(st, "claim", person("b"), { now: 1500 });
    assert.equal(st.holder.id, "b", "press by another steals at once");
    st = applyFloorAction(st, "claim", person("b"), { now: 1600 });
    assert.equal(st.holder.id, "b", "claim by holder does not toggle off");
    st = applyFloorAction(st, "release", person("a"), { now: 1700 });
    assert.equal(st.holder.id, "b", "stolen-from release does not clear stealer");
    st = applyFloorAction(st, "release", person("b"), { now: 1800 });
    assert.equal(st.holder, null, "release clears");
    st = applyFloorAction(st, "request", person("a"), { now: 1900 });
    assert.equal(st.holder.id, "a");
    st = applyFloorAction(st, "request", person("b"), { now: 2000 });
    assert.equal(st.holder.id, "b", "tap by another transfers at once, no queue");
    assert.equal(st.queue.length, 0);
    st = applyFloorAction(st, "request", person("b"), { now: 3000 });
    assert.equal(st.holder, null, "tap self releases");
    st = applyFloorAction(st, "request", person("veil1", true), { now: 4000 });
    assert.equal(st.holder.name, "a participant"); assert.equal(st.holder.anonymous, true);
    st = applyFloorAction(st, "seize", person("host"), { now: 5000, hostOverride: true });
    assert.equal(st.holder.id, "host", "host tap transfers like anyone");
    st = applyFloorAction(st, "leave", person("host"), { now: 6000 });
    assert.equal(st.holder, null, "leave clears, no auto-grant");
    st = applyFloorAction(st, "request", person("a"), { now: 7000 });
    st = applyFloorAction(st, "timeout", null, { now: 7000 + FLOOR_IDLE_MS + 1 });
    assert.equal(st.holder, null, "idle clears");
    const seq = st.seq;
    st = applyFloorAction(st, "release", person("nobody"), { now: 999999 });
    assert.equal(st.seq, seq, "no-op does not bump seq");
});

test("floor wiring: relay kind, host arbitration, MCP forward, protocol", () => {
    assert.match(RELAY, /'floor'/);
    assert.match(ROOM, /"floor": function \(env, msg\)/);
    assert.match(ROOM, /handleFloorIntent\(String\(msg\.action/);
    assert.match(ROOM, /action: "host_floor"/);
    assert.match(ROOM, /data-room-talk/);
    assert.ok(!ROOM.includes("data-room-floor-request"), "no separate identify button");
    assert.ok(!ROOM.includes("data-room-push-talk"), "no duplicate hold-to-talk button");
    assert.match(ROOM, /tapFloor\("claim"\)/);
    assert.match(ROOM, /tapFloor\("release"\)/);
    assert.match(ROOM, /aria-pressed/); assert.ok(!ROOM.includes("Queue to identify"), "no queue UI");
    assert.match(ROOM, /SPEAKER IDENTIFICATION \(hold-to-talk\) — holding the one Hold to talk control identifies who is speaking/);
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
