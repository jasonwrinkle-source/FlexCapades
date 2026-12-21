"use strict";
/* Static pins for the phone-client facilitator visual
   (display only) in 10h-sentinel-room.js, plus behaviour
   checks on the extracted validator. The module is a
   browser IIFE, so the wiring is pinned by source text and
   only the pure validator is executed. */
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const modulePath = path.join(__dirname, "..", "app", "js",
    "modules", "10h-sentinel-room.js");
const src = fs.readFileSync(modulePath, "utf8");

function pin(pattern, label) {
    assert.match(src, pattern, label);
}

test("session state starts with no visual", () => {
    pin(/this\.visual = null;/, "Session visual=null");
});

test("visual is a host-control envelope kind", () => {
    pin(/var hostControl = \["info", "door", "admit", "reject", "roster",\s*"step", "focus", "reasons", "visual"\]/,
        "hostControl includes visual");
    pin(/case "visual":\s*(?:\/\/[^\n]*\n\s*)*this\.applyVisual\(msg\.visual \|\| msg\);/,
        "apply case visual stores via applyVisual");
    pin(/Session\.prototype\.applyVisual = function \(raw\)/,
        "applyVisual exists");
    pin(/if \(visual\.kind === "clear"\) \{\s*this\.visual = null;/,
        "kind clear empties the visual");
});

test("validator shape: kinds, skin, topic, alt, svg", () => {
    pin(/var VISUAL_KINDS = \["geometry", "glyph", "aggregate"\];/,
        "visual kinds");
    pin(/var VISUAL_SVG_MAX = 60000;/, "svg length cap 60000");
    pin(/svg\.length > VISUAL_SVG_MAX/, "cap enforced on raw svg");
    pin(/\/\^<svg\[\\s>\]\/i/, "svg must start with <svg");
    pin(/alt: String\(raw\.alt \|\| ""\)\.trim\(\)\.slice\(0, 500\)/,
        "alt capped");
    pin(/skin && !\/\^\[a-z\]\+capades\$\//, "skin shape checked");
});

test("validator rejects active markup", () => {
    pin(/script\|foreignObject/, "script and foreignObject banned");
    pin(/\\bon\[a-z\]\+\\s\*=/, "on* handlers banned");
    pin(/javascript\\s\*:/, "javascript: banned");
    pin(/target\.charAt\(0\) !== "#"/,
        "href/src fragment-only, so javascript: hrefs die too");
});

test("applyMcpEvent visual branch gates on current topic", () => {
    pin(/ev\.type === "visual" \|\| ev\.kind === "visual"/,
        "visual event branch");
    pin(/!s\.focus \|\| s\.focus\.topicId !== visual\.topicId/,
        "topic must match current focus");
    pin(/ackMcpEvent\(seq, "rejected-not-current-topic"\)/,
        "not-current-topic ack");
    pin(/ackMcpEvent\(seq, "rejected-invalid-visual"\)/,
        "invalid-visual ack");
    pin(/ackMcpEvent\(seq, "rejected-vanilla-law"\)/,
        "vanilla-law ack for the visual skin");
    pin(/s\.visual = visual\.kind === "clear" \? null : visual;/,
        "host stores or clears");
    pin(/s\.post\("visual", \{ visual: visual \}\)/,
        "whole-room broadcast");
    pin(/s\.post\("breakout", \{ action: "visual",\s*groupId: ownBreakoutGroup\(s\)\.id, visual: visual \}\)/,
        "breakout broadcast mirrors reasons scoping");
    pin(/renderLive\(true\);/, "host re-renders");
});

test("participant breakout visual stays subgroup-scoped", () => {
    pin(/msg\.action === "focus" \|\| msg\.action === "reasons" \|\|\s*msg\.action === "visual" \|\|\s*msg\.action === "floor"/,
        "breakout scoped actions include visual");
    pin(/msg\.action === "visual" &&\s*msg\.visual !== undefined/,
        "breakout visual applied only in scoped branch");
});

test("render: figure panel after overlay/reasons and no-topic", () => {
    pin(/function visualPanelHtml\(s\)/, "visualPanelHtml exists");
    pin(/'<figure data-room-visual data-visual-kind="'/,
        "figure with data-room-visual");
    pin(/'<figcaption class="safety-hint">' \+\s*esc\(visual\.alt/,
        "figcaption alt escaped");
    pin(/var visual = validateVisual\(s\.visual\);/,
        "render re-validates stored visual");
    const inserts = src.match(/topicHtml \+= visualPanelHtml\(s\);/g);
    assert.equal(inserts.length, 3,
        "no-topic, map-topic and non-map insertions");
    pin(/topicHtml \+= groupOverlayHtml\(s\);\s*topicHtml \+= visualPanelHtml\(s\);/,
        "after group overlay when no topic");
    pin(/topicHtml \+= reasonPanelHtml\(s, q2\.id\);\s*topicHtml \+= visualPanelHtml\(s\);/,
        "after reason panel on a map topic");
});

test("late join replays visual; info carries it; sig tracks it", () => {
    pin(/\["step", "focus", "roster", "reasons", "visual"\]/,
        "late-join replay kinds include visual");
    pin(/else if \(msg\.visual\) this\.applyVisual\(msg\.visual\);/,
        "info carry applied");
    pin(/s\.info\.visual = s\.visual;/, "host info carries visual");
    pin(/visual: visualSig,/, "render signature includes visual");
});

test("edited visual lines stay within the 500-char law", () => {
    for (const line of src.split("\n")) {
        if (/visual/i.test(line)) {
            assert.ok(line.length <= 500,
                "visual line too long: " + line.slice(0, 80));
        }
    }
});

/* Behaviour: extract the pure validator block and run it. */
const start = src.indexOf("var VISUAL_KINDS");
const end = src.indexOf("/* ---------- room session ---------- */");
assert.ok(start >= 0 && end > start, "validator block found");
const validateVisual = new Function(
    src.slice(start, end) + "\nreturn validateVisual;")();

const good = {
    kind: "geometry", skin: "flexcapades", topicId: "xab0001",
    alt: "Two poles <b> apart",
    svg: '<svg viewBox="0 0 10 10"><defs>' +
        '<linearGradient id="g"/></defs>' +
        '<rect width="10" height="10" fill="url(#g)"/>' +
        '<use href="#g"/></svg>'
};

test("validator accepts a clean visual and clear", () => {
    const v = validateVisual(good);
    assert.equal(v.kind, "geometry");
    assert.equal(v.topicId, "xab0001");
    assert.equal(validateVisual({ kind: "clear" }).kind, "clear");
    for (const kind of ["glyph", "aggregate"]) {
        assert.equal(validateVisual({ ...good, kind }).kind, kind);
    }
});

test("validator rejects active or malformed svg", () => {
    const bad = [
        "<svg><script>alert(1)</script></svg>",
        "<svg><foreignObject><div>x</div></foreignObject></svg>",
        '<svg onload="alert(1)"></svg>',
        '<svg><rect onclick="alert(1)"/></svg>',
        '<svg><a href="javascript:alert(1)"><text>x</text></a></svg>',
        '<svg><use href="&#106;avascript:alert(1)"/></svg>',
        '<svg><image href="https://example.com/x.png"/></svg>',
        "<svg><style>body{display:none}</style></svg>",
        '<svg style="position:fixed;inset:0"></svg>',
        "<div>not svg</div>",
        "<svg><rect/></svg>trailing",
        "<svg>" + "x".repeat(60000) + "</svg>"
    ];
    for (const svg of bad) {
        assert.equal(validateVisual({ ...good, svg }), null, svg.slice(0, 60));
    }
    assert.equal(validateVisual({ ...good, kind: "photo" }), null);
    assert.equal(validateVisual({ ...good, topicId: "bad id!" }), null);
    assert.equal(validateVisual({ ...good, skin: "evil" }), null);
    assert.equal(validateVisual(null), null);
});
