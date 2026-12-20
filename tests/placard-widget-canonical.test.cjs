require("./helpers/ensure-bundles.cjs"); // generated bundles: build once if absent
// Canonical widget library, single source (owner order 2026-12-15):
// the widget code lives once on the library page
// (site-tree/public_html/widgets/placard-widget.js/.css); the app
// bundle and app.css carry those exact bytes verbatim, Scene
// Sentinel mounts SXPlacardWidget embed instead of bespoke
// sliders, and the widget-pack duplicate stays deleted.
const test = require("node:test");
const assert = require("node:assert/strict");
const { readFileSync, existsSync } = require("node:fs");
const vm = require("node:vm");

const canonicalJs = readFileSync("site-tree/public_html/widgets/placard-widget.js", "utf8");
const canonicalCss = readFileSync("site-tree/public_html/widgets/placard-widget.css", "utf8");

test("app bundle and app.css carry the canonical widget verbatim", () => {
    const boot = readFileSync("app/data/data-bootstrap.js", "utf8");
    const css = readFileSync("app/css/app.css", "utf8");
    assert.ok(boot.includes(canonicalJs), "data-bootstrap.js inlines placard-widget.js verbatim");
    assert.equal(boot.split("window.SXPlacardWidget = {").length - 1, 1, "exactly one widget implementation in bundle");
    assert.ok(css.includes(canonicalCss), "app.css inlines placard-widget.css verbatim");
    assert.ok(!boot.includes("CapadesWidgets"), "no widget-pack API in bundle");
});

test("widget-pack duplicate stays deleted; character-mortality is a thin mount", () => {
    for (const p of [
        "packaging-scripts/build-widget-pack.py",
        "app/data/widget-pack.js",
        "app/data/widget-pack.css",
        "app/js/widget-pack-src/wp-adapter.js",
        "app/js/widget-pack-src/wp-pack.css",
    ]) assert.ok(!existsSync(p), p + " deleted");
    const cm = readFileSync("site-tree/public_html/widgets/character-mortality.html", "utf8");
    assert.ok(cm.includes('src="placard-widget.js"'), "loads canonical library");
    assert.ok(cm.includes("SXPlacardWidget.mount"), "thin mount");
    assert.ok(cm.length < 4000, "no inline fork (" + cm.length + " bytes)");
});

test("canonical widget: disabled opt, flank labels, read-only reasons", () => {
    assert.ok(canonicalJs.includes("opts.disabled"), "disabled opt");
    assert.ok(!canonicalJs.includes("root.inert = true"), "disabled: poles live, only rating controls dead");
    assert.ok(canonicalJs.includes("flankLabels"), "flankLabels opt");
    assert.ok(!canonicalJs.includes("pw-reasons:"), "no self-selected reasons storage");
    assert.ok(!canonicalJs.includes("click to select yours"), "reasons read-only (2026-12-13 reversal)");
    assert.ok(canonicalCss.includes(".pw-disabled"), "disabled styling");
});

test("Sentinel mounts the canonical embed; bespoke sliders are gone", () => {
    const src = readFileSync("app/js/modules/10e-setter-ai-byok.js", "utf8");
    assert.ok(src.includes("window.SXPlacardWidget.mount(mountHost, opts)"), "mounts canonical widget");
    assert.ok(src.includes("opts.disabled = !pid"), "no-profile mount is disabled");
    assert.ok(src.includes("Not recording — load your profile above"), "not-recording note kept");
    assert.ok(!src.includes("data-live-slider"), "no bespoke range sliders");
    assert.ok(!src.includes("data-live-flank"), "no bespoke flank toggle");
});

// Pure seed/write-plan behaviour, extracted from the adapter.
function loadAdapter() {
    const sandbox = { window: {}, console };
    vm.createContext(sandbox);
    vm.runInContext(canonicalJs, sandbox);
    const src = readFileSync("app/js/modules/03f0-canonical-widget-host.js", "utf8");
    const start = src.indexOf("    function liveClamp(");
    const end = src.indexOf("        window.SX = window.SX || {};", start);
    assert.ok(start >= 0 && end > start, "adapter segment found");
    vm.runInContext(src.slice(start, end) + "\nwindow.SX={sxLiveWidgetSeed:liveWidgetSeed,sxLiveWidgetWritePlan:liveWidgetWritePlan};", sandbox);
    return sandbox.window.SX;
}
const sageDiamond = {
    id: "xsa0001", label: "Best model for writing", skin: "sagecapades",
    widget: "diamond", stance: true, single: false,
    poles: ["claude", "chatgpt", "gemini", "grok"].map(k => ({ key: k, label: k })),
    topic: { id: "xsa0001", name: "Best model for writing", widget: "diamond",
             poles: ["claude", "chatgpt", "gemini", "grok"].map(k => ({ key: k, label: k })) },
};

test("seed/write-plan: Sage diamond advocacy-only never invents receptivity", () => {
    const SX = loadAdapter();
    const rec = { claude: 80, chatgpt: 40, gemini: 0, grok: 0, intensity: 80,
                  advocacy: { claude: 80, chatgpt: 40, gemini: 0, grok: 0, intensity: 80 } };
    const { opts, snap } = SX.sxLiveWidgetSeed(sageDiamond, rec);
    assert.equal(opts.embed, true);
    assert.ok(opts.advPoles.includes("claude:80"), "advocacy seeded");
    assert.equal(opts.recPoles, undefined, "receptivity unseeded = no position");
    // Person moves advocacy only; widget reports both flanks (rec defaults).
    const raw = { advocacy: { claude: 90, chatgpt: 40, gemini: 0, grok: 0, intensity: 100 },
                  receptivity: { claude: 0, chatgpt: 0, gemini: 0, grok: 0, intensity: 100 } };
    const plan = SX.sxLiveWidgetWritePlan(sageDiamond, snap, raw, null);
    assert.equal(plan.length, 1, "only the moved flank writes");
    assert.equal(plan[0].flank, "advocacy");
    assert.equal(plan[0].bag.claude, 90);
    assert.equal(plan[0].bag.intensity, 90, "intensity = signed strongest pole");
});

test("seed/write-plan: untouched seed writes nothing; triangle drag-off clears", () => {
    const SX = loadAdapter();
    const rec = { advocacy: { claude: 80, chatgpt: 40, gemini: 0, grok: 0, intensity: 80 },
                  receptivity: { claude: 10, chatgpt: 0, gemini: 0, grok: 0, intensity: 10 } };
    const { snap } = SX.sxLiveWidgetSeed(sageDiamond, rec);
    const same = { advocacy: { claude: 80, chatgpt: 40, gemini: 0, grok: 0, intensity: 100 },
                   receptivity: { claude: 10, chatgpt: 0, gemini: 0, grok: 0, intensity: 100 } };
    assert.equal(SX.sxLiveWidgetWritePlan(sageDiamond, snap, same, null).length, 0);
    const tri = { ...sageDiamond, widget: "triangle",
        poles: sageDiamond.poles.slice(0, 3),
        topic: { ...sageDiamond.topic, widget: "triangle", poles: sageDiamond.topic.poles.slice(0, 3) } };
    const t = SX.sxLiveWidgetSeed(tri, { advocacy: { claude: 50, chatgpt: 30, gemini: 20, intensity: 100 } });
    const cleared = SX.sxLiveWidgetWritePlan(tri, t.snap,
        { advocacy: { intensity: 100 }, receptivity: { claude: 23, chatgpt: 23, gemini: 23, intensity: 70 } }, null);
    assert.equal(cleared.map(a => a.kind + ":" + a.flank).join(","), "clear:advocacy");
    assert.equal(SX.sxLiveWidgetWritePlan(tri, t.snap, null, null).length, 2, "both off clears both");
});

test("seed/write-plan: mixed-sign radar flank untouched writes nothing, moved spoke keeps other signs", () => {
    // Batch 4 validation defect (2026-12-20): radar seeding used to
    // discard negative spoke signs, so touching one spoke rewrote
    // opposition as approval on every other spoke.
    const SX = loadAdapter();
    const rec = { advocacy: { claude: 80, chatgpt: -40, gemini: 0, grok: -70, intensity: 80 } };
    const { opts, snap } = SX.sxLiveWidgetSeed(sageDiamond, rec);
    assert.ok(opts.advPoles.includes("chatgpt:-40"), "negative spoke seeded signed");
    const same = { advocacy: { claude: 80, chatgpt: -40, gemini: 0, grok: -70, intensity: 100 },
                   receptivity: { claude: 0, chatgpt: 0, gemini: 0, grok: 0, intensity: 100 } };
    assert.equal(SX.sxLiveWidgetWritePlan(sageDiamond, snap, same, null).length, 0,
        "untouched mixed-sign flank writes nothing");
    const moved = { advocacy: { claude: 90, chatgpt: -40, gemini: 0, grok: -70, intensity: 100 },
                    receptivity: same.receptivity };
    const plan = SX.sxLiveWidgetWritePlan(sageDiamond, snap, moved, null);
    assert.equal(plan.length, 1);
    assert.equal(plan[0].bag.chatgpt, -40, "opposition preserved on untouched spoke");
    assert.equal(plan[0].bag.grok, -70, "opposition preserved on untouched spoke");
});

test("seed/write-plan: pair common level preserved; give/receive sides independent", () => {
    const SX = loadAdapter();
    const pair = { id: "x", label: "Pair", skin: "sagecapades", widget: "xy-switchbox",
        stance: true, single: false,
        poles: [{ key: "a", label: "A" }, { key: "b", label: "B" }],
        topic: { id: "x", name: "Pair", widget: "xy-switchbox",
                 poles: [{ key: "a", label: "A" }, { key: "b", label: "B" }] } };
    const { opts, snap } = SX.sxLiveWidgetSeed(pair,
        { a: 70, b: 30, advocacy: { a: 70, b: 30, intensity: -20 } });
    assert.equal(opts.adv, -20, "lean from pole difference");
    const plan = SX.sxLiveWidgetWritePlan(pair, snap,
        { advocacy: {}, receptivity: {} },
        { adv: 10, advApp: 40, rec: null, recApp: 0 });
    assert.equal(plan.length, 1);
    assert.equal(plan[0].bag.a, 40, "common level 50 preserved: 50-10");
    assert.equal(plan[0].bag.b, 60, "common level 50 preserved: 50+10");
    assert.equal(plan[0].bag.intensity, 40);

    const gr = { id: "y", label: "GR", skin: "sexcapades", widget: null,
        stance: false, single: false,
        poles: [{ key: "give", label: "Give" }, { key: "receive", label: "Receive" }],
        topic: { id: "y", name: "GR", widget: null, poles: [],
                 give_label: "Give", receive_label: "Receive" } };
    const g = SX.sxLiveWidgetSeed(gr, { give: 50, giveIntensity: 50, receive: 20, receiveIntensity: 20 });
    const gplan = SX.sxLiveWidgetWritePlan(gr, g.snap, { advocacy: {}, receptivity: {} },
        { adv: 80, advApp: 80, rec: 20, recApp: 20 });
    assert.equal(gplan.length, 1, "only changed side writes");
    assert.deepEqual({ ...gplan[0].values }, { give: 80, giveIntensity: 80 });
});

test("widget migration: every app surface mounts canonical; duplicate renderers gone", () => {
    const surfaces = {
        placard: readFileSync("app/js/modules/03e1a-placard-sync.js", "utf8"),
        hotList: readFileSync("app/js/modules/03d3-outline-rows.js", "utf8"),
        popup: readFileSync("app/js/modules/03f-polygon-widgets.js", "utf8"),
        host: readFileSync("app/js/modules/03f0-canonical-widget-host.js", "utf8"),
    };
    assert.ok(surfaces.placard.includes("sxMountCanonicalWidget(host, id"), "placard mounts canonical");
    assert.ok(surfaces.hotList.includes("sxMountCanonicalWidget(canonicalHost, e.id"), "Hot List row mounts canonical");
    assert.ok(surfaces.popup.includes("sxMountCanonicalWidget(stage, topicId"), "popup mounts canonical");
    assert.ok(surfaces.host.includes("window.SXPlacardWidget.mount(hostEl, wopts)"), "host mounts SXPlacardWidget");
    const spoke = readFileSync("app/js/modules/02f-spoke-geometry.js", "utf8");
    assert.ok(spoke.includes("map-readout-chip"), "hypermap paints readout chip");
    assert.ok(!spoke.includes("map-triangle-hit") && !spoke.includes("direction-hit"), "no interactive SVG widget painted");
    for (const p of [
        "app/js/modules/03f1a-tri-tetrad-widgets.js",
        "app/js/modules/03f1b-compass-pentad-widgets.js",
        "app/js/modules/03f2-switchbox-widget.js",
        "app/js/modules/03f3-cross-slider.js",
        "app/js/modules/03f4-polespace-switchbox.js",
    ]) assert.ok(!existsSync(p), p + " deleted");
    const bundle = readFileSync("app/data/data-bootstrap.js", "utf8");
    for (const entry of ["sxCreateCrossSlider", "sxMountCrossPair", "sxCreatePoleSpaceSwitchbox",
                         "sxBindTriangleWidget", "sxDrawRadarPolygonWidget", "sxMapRadarDragStart"]) {
        assert.ok(!bundle.includes("function " + entry), entry + " entry point gone from bundle");
    }
    assert.ok(canonicalJs.includes("opts.compact"), "compact opt");
    assert.ok(canonicalJs.includes("opts.onRelease"), "onRelease opt");
    assert.ok(canonicalJs.includes("pw-xs-unrated"), "unrated ghost puck");
    assert.ok(canonicalJs.includes("wasOffEnd"), "drag-off unrates cross flank");
});

test("seed/write-plan: cross drag-off clears only that flank; unrated stays unrated", () => {
    const SX = loadAdapter();
    const pair = { id: "x", label: "Pair", skin: "sagecapades", widget: "xy-switchbox",
        stance: true, single: false,
        poles: [{ key: "a", label: "A" }, { key: "b", label: "B" }],
        topic: { id: "x", name: "Pair", widget: "xy-switchbox",
                 poles: [{ key: "a", label: "A" }, { key: "b", label: "B" }] } };
    const seeded = SX.sxLiveWidgetSeed(pair, { advocacy: { a: 70, b: 30, intensity: 40 } });
    assert.equal(seeded.opts.rec, null, "unseeded receptivity is unrated, not centre");
    const plan = SX.sxLiveWidgetWritePlan(pair, seeded.snap, { advocacy: {}, receptivity: {} },
        { adv: null, advApp: 40, rec: null, recApp: 0 });
    assert.equal(plan.map(a => a.kind + ":" + a.flank).join(","), "clear:advocacy");
    const untouched = SX.sxLiveWidgetWritePlan(pair, seeded.snap, { advocacy: {}, receptivity: {} },
        { adv: -20, advApp: 40, rec: null, recApp: 0 });
    assert.equal(untouched.length, 0, "touching nothing writes nothing");
});
