// Milestone dialogs (2026-12-13, Jason report): core-map and deeper-map
// boxes popped once per session because shown-state was an in-memory
// Map. They must show once ever per profile+skin (persisted), never
// pop for already-achieved state on load/session start, and still show
// on a genuine new crossing. Behavioral proof is the headless probe;
// these pin the mechanism in source.
const { readFileSync } = require("node:fs");
const assert = require("node:assert/strict");
const test = require("node:test");

const state = (readFileSync("app/js/modules/03d0a-outline-state-hotlist-guided-ladder.js", "utf8") + readFileSync("app/js/modules/03d0b-outline-state-progress-milestones-tabs.js", "utf8"));
const timer = readFileSync("app/js/modules/03d2-outline-timer.js", "utf8");

test("shown-state persists per profile+skin in localStorage", () => {
    assert.ok(state.includes('MILESTONE_SHOWN_KEY = "sx_milestone_shown_v1"'));
    assert.ok(state.includes("SexcapadesRuntime.Storage.local.set(MILESTONE_SHOWN_KEY"));
    assert.ok(state.includes("SexcapadesRuntime.Storage.local.get(MILESTONE_SHOWN_KEY"));
    assert.ok(/function milestoneKey\(e\)[\s\S]*?SX_ACTIVE_SKIN/.test(state));
});

test("baseline seeds already-achieved milestones silently", () => {
    assert.ok(state.includes("function sxSeedMilestoneBaseline(e)"));
    assert.ok(state.includes("milestoneBaselineSeeded"));
    // Seeded on Hot List status refresh (open/load), before any pop path.
    assert.ok(timer.includes("sxSeedMilestoneBaseline(Go)"));
});

test("genuine crossing still shows; pre-baseline already-complete does not", () => {
    assert.ok(state.includes("t < p.cumEnd && prog.totalRated >= p.cumEnd"));
    assert.ok(state.includes("showMilestoneCelebration(e, genuine.cumEnd, genuine)"));
    assert.ok(state.includes("showMilestoneCelebration(e, p.cumEnd, p)"));
});
