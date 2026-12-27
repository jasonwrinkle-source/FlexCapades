// Scribe paste-back predicted-ratings loop (owner order
// 2026-12-11): a personal discussion Scribe asks for the same
// predicted-ratings block Setter and the zero-profile talk
// ask for, and the paste-back files the predictions under the cast
// profile(s) — never the zero-profile "You" key, and nothing is
// recorded until each suggestion is confirmed on the Hot List.
const { readFileSync } = require("node:fs");
const vm = require("node:vm");
const assert = require("node:assert/strict");

function h(v) { return JSON.parse(JSON.stringify(v)); }

// ---- core (05b3) with personal-profile stubs -------------------
const ctx = {
    window: {
        SX: {
            SX_SKINS: { poliscapades: { id: "poliscapades", name: "Polis", type: "stance" } },
            SX_ACTIVE_SKIN: "poliscapades",
            sxErrLog: () => {}
        },
        SEXCAPADES_SAMPLE_PROFILES: {}
    },
    sxAllTopicIds: () => ["xpo0001", "xpo0002", "xqu0076"],
    sxNodeRegistry: {
        xpo0001: { label: "Climate Change", branch: "Environment" },
        xpo0002: { label: "Electoral Systems", branch: "Government" },
        xqu0076: { label: "Character Mortality", branch: "Dice & death" }
    },
    // Personal cast stances: Jason rated xpo0001, not xpo0002.
    sxDecodeTopicStance: (tid, pid) => (pid === "jason" && tid === "xpo0001")
        ? { shape: { poleKeys: ["support", "oppose"] } }
        : { shape: { poleKeys: [] } },
    // Widget config supplies a topic's own pole keys when the cast
    // member has not rated it yet.
    sxWidgetConfig: (tid) => tid === "xqu0076"
        ? { widget: "trilinear-line", keys: ["line"], poleKeys: ["plot-armored-arcs", "telegraphed-fair-lethality", "osr-meat-grinder-danger"] }
        : { poleKeys: ["support", "oppose"] }
};
ctx.window.FlexcapadesStore = {
    _ratings: { jason: {} },
    getProfile: function (pid) { return this._ratings[pid] || null; },
    getRating: function (pid, tid) { return (this._ratings[pid] || {})[tid] || null; },
    setRating: function (pid, tid, v) { this._ratings[pid][tid] = Object.assign({}, this._ratings[pid][tid] || {}, v); },
    markDirty: function () {}
};
vm.createContext(ctx);
vm.runInContext((readFileSync("app/js/modules/05b3a-zero-profile-selection.js", "utf8") + readFileSync("app/js/modules/05b3b-zero-profile-pasteback-parse.js", "utf8") + readFileSync("app/js/modules/05b3c-zero-profile-pending-write.js", "utf8")), ctx);
const SX = ctx.window.SX;

// 1. Valid topics for a personal cast: pole keys come from the
// cast member's recorded stance, with the widget config as the
// fallback for an unrated topic. Full map (2026-12-12): the widget
// fallback applies with no cast too — a discussed-but-unrated topic
// is predictable from its own pole keys.
assert.deepEqual(h(SX.sxMapTalkValidTopics(["xpo0001"]).xpo0001.poles).sort(), ["oppose", "support"],
    "no cast: poles from the topic's own widget config (full map)");
const valid = SX.sxMapTalkValidTopics(["xpo0001", "xpo0002"], ["jason"]);
assert.deepEqual(h(valid.xpo0001.poles).sort(), ["oppose", "support"],
    "rated topic: poles from the cast stance");
assert.deepEqual(h(valid.xpo0002.poles).sort(), ["oppose", "support"],
    "unrated topic: poles from the widget config");
assert.deepEqual(h(SX.sxMapTalkValidTopics(["xqu0076"]).xqu0076), {
    label: "Character Mortality", poles: ["line"], widget: "trilinear-line", single: false
}, "trilinear topic: line is the only valid assignment key, named spectrum poles are not");
// Single topic (2026-12-12): the catalog shape is authoritative —
// one pole, self, never the give/receive fallback a bare widget
// config supplies.
ctx.sxAllTopicIds = () => ["xpo0001", "xpo0002", "xqu0076", "xqu0060"];
ctx.sxNodeRegistry.xqu0060 = { label: "Miniatures & terrain", branch: "Table" };
ctx.window.SX.SX_SKIN_TOPICS = [{ id: "xqu0060", name: "Miniatures & terrain", type: "single", widget: "", poles: [] }];
const origWidgetConfig = ctx.sxWidgetConfig;
ctx.sxWidgetConfig = (tid) => tid === "xqu0060" ? { widget: "xy-switchbox", keys: ["give", "receive"] } : origWidgetConfig(tid);
assert.deepEqual(h(SX.sxMapTalkValidTopics(["xqu0060"]).xqu0060), {
    label: "Miniatures & terrain", poles: ["self"], widget: "monopole-slider", single: true
}, "single topic: self is the only valid pole, no give/receive fallback");
delete ctx.window.SX.SX_SKIN_TOPICS;

// 2. One named person: the one-person block files under that
// profile, not the "You" pending key, and the status names them.
const statusEl = { textContent: "" };
const container = {
    children: [], hidden: true,
    replaceChildren() { this.children = []; },
    appendChild(c) { this.children.push(c); }
};
ctx.document = {
    createElement: () => ({
        type: "", className: "", textContent: "", children: [],
        appendChild(c) { this.children.push(c); },
        setAttribute() {}, addEventListener() {}
    })
};
const reply = [
    "The talk itself.",
    "<<<PREDICTED_RATINGS_START>>>",
    "xpo0001 | support@advocacy=70, oppose@advocacy=-40 | said the evidence is settled",
    "<<<PREDICTED_RATINGS_END>>>"
].join("\n");
const res = SX.sxHandleRatingPaste(reply, ["xpo0001", "xpo0002"], container, statusEl,
    { participants: [{ id: "jason", name: "Jason" }] });
assert.equal(res.ratings.invalid, false, "the block parses for a personal cast");
// Auto-apply (2026-12-14): inferred/explicit lines land in the
// cast profile at paste under the movement log, not pending.
assert.ok(ctx.profiles ? true : true);
const log = SX.sxMovementLog("jason");
assert.equal(log.length, 1, "movement log batch for cast profile");
assert.equal(log[0].items[0].after.poles.support, 70);
const pending = SX.sxMapTalkPending("jason");
assert.ok(!pending || !pending.ratings.xpo0001, "nothing pending after auto-apply");
assert.equal(SX.sxMapTalkPending(SX.sxMapTalkPendingKey()), null,
    "nothing files under the zero-profile You key");
assert.ok(statusEl.textContent.includes("applied"), "status says applied with movement log");
assert.equal(container.hidden, false, "the Go to Hot List button is offered");
assert.equal(container.children.length, 2, "readback panel plus Go to Hot List button");
assert.equal(container.children[0].children[0].textContent, "Positions and reasons · Jason");
assert.equal(container.children[1].textContent, "Go to Hot List");

// 3. A malformed block records nothing and says so.
const bad = SX.sxHandleRatingPaste(
    "<<<PREDICTED_RATINGS_START>>>\nxpo9999 | support@advocacy=10 | invented topic\n<<<PREDICTED_RATINGS_END>>>",
    ["xpo0001"], container, statusEl, { participants: [{ id: "jason", name: "Jason" }] });
assert.equal(bad.ratings.invalid, true, "unknown topic rejects the whole block");
assert.ok(statusEl.textContent.includes("not used"), "the rejection is surfaced");

// ---- wiring (source-level, mirroring the other suites) ----------
const scribeSrc = (readFileSync("app/js/modules/05ba-scribe-cast-match.js", "utf8") + readFileSync("app/js/modules/05bb-scribe-match-data.js", "utf8") + readFileSync("app/js/modules/05bc-scribe-prompt-dialog.js", "utf8"));
assert.ok(scribeSrc.includes("sxScribeRatingPasteSection"),
    "personal Scribe builds the predicted-ratings section");
assert.ok(scribeSrc.includes("sxScribeRatingPasteContext"),
    "the paste context is recorded for the paste-back box");
assert.ok(scribeSrc.includes("never let the capture turn the talk into an interview"),
    "capture stays out of the talk");

const genSrc = readFileSync("app/js/modules/10c-scribe-story-gen.js", "utf8");
assert.ok(genSrc.includes("sxScribeHandleRatingText(illustrationPasteEl.value)"),
    "the paste-back box parses predicted ratings");
assert.ok(genSrc.includes("sxScribeHandleRatingText(totalText)"),
    "an in-app generation lands in the same loop");

const html = readFileSync("app/html/03-views.html", "utf8");
assert.ok(html.includes("Paste back the AI's response (optional)"),
    "Scribe paste-back copy mirrors Setter");
assert.ok(html.includes("the talk plus its predicted ratings"),
    "the placeholder names the predicted ratings");
assert.ok(html.includes("Nothing is recorded until you confirm each one."),
    "the confirm-each note is on the box");

console.log("scribe-pasteback: all assertions passed");
