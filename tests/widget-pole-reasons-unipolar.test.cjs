// Jason's live widget rulings (2026-12-19, Quest room phone):
// (1) reasons listed on/under their poles in the widget, grouped
//     by pole — not only in All Reasons / a hovertip;
// (2) pole hovertips reliably activatable: pole labels are real
//     buttons with a full touch target, tap pins the tip, and a
//     label press is never swallowed by a drag surface;
// (3) numeric pole values struck from the widget readout — the
//     graphic is the readout (receipt grammar unchanged);
// (4) underneath the three-pole (triangular) widget ONLY, the
//     advocacy/receptivity intensity sliders are one unipolar
//     bar: filled disc advocacy, ring receptivity, independent
//     flanks, coincident pucks still grabbable.
const test = require("node:test");
const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");

const js = readFileSync("site-tree/public_html/widgets/placard-widget.js", "utf8");
const css = readFileSync("site-tree/public_html/widgets/placard-widget.css", "utf8");

test("reasons grouped under their poles", () => {
    assert.ok(js.includes('data-pw="pole-reasons"'), "pole-reasons slot in template");
    assert.ok(js.includes("function buildPoleReasons()"), "pole reason builder");
    assert.ok(js.includes('section.setAttribute("data-pole-reasons", pole.key)'),
        "one group per pole, keyed by pole");
    assert.ok(js.includes('"Reasons for " + (pole.label || pole.key)'),
        "group labelled by its pole");
    assert.ok(js.includes("buildPoleReasons();\n  syncPoleFlash();"),
        "built on mount");
    assert.ok(js.includes('if (typeof buildPoleReasons === "function") buildPoleReasons();'),
        "highlight refresh rebuilds pole lists");
    assert.ok(css.includes(".pw-pole-reason-group"), "pole reason group styled");
    assert.ok(css.includes(".pw-compact .pw-pole-reasons{display:none}"),
        "compact rows skip the lists");
});

test("pole hovertip targets are buttons with touch size, tap pins", () => {
    assert.ok(js.includes('\'<button type="button" class="pw-corner"'),
        "triangle corner poles are buttons");
    assert.ok(js.includes('\'<button type="button" class="pw-pole"'),
        "pole row labels are buttons");
    assert.ok(js.includes('<button type="button" class="pw-pole-slider-name"'),
        "slider pole names are buttons");
    assert.ok(css.includes(".pw button.pw-pole,.pw button.pw-corner,.pw button.pw-pole-slider-name{min-height:44px"),
        "44px touch target");
    assert.ok(js.includes('el.addEventListener("pointerdown", function (ev) {\n      ev.stopPropagation();'),
        "label press not swallowed by drag surfaces");
    assert.ok(js.includes('e.target.closest("[data-tip-name]")) return; // pole label tap opens its tip'),
        "stage drag yields to pole label taps");
    assert.ok(!js.includes("if (!poleKey || !poleReasons(poleKey).reasons.length) return;"),
        "tap pins tip even without reasons");
});

test("no numeric pole values in the widget readout", () => {
    assert.ok(!js.includes("pw-pole-slider-val"), "pole slider numeric val gone");
    assert.ok(!js.includes("pw-intensity-val"), "intensity numeric val gone");
    assert.ok(js.includes("No numeric pole values listed (Jason 2026-12-19)"),
        "shape readout names-only");
    assert.ok(!js.includes('esc(poles[idx].label || poles[idx].key) +\n              " " + kv[1]'),
        "readout no longer lists pole numbers");
    assert.ok(js.includes('vals.innerHTML = ""; // no numeric readouts'),
        "cross vals struck");
    assert.ok(js.includes("tick marks only, no numeric labels"),
        "appetite tick numbers struck");
    assert.ok(js.includes('"Position set on the graphic; no numeric readout"'),
        "aria text carries no numbers");
});

test("unipolar disc/ring bar only under the triangular widget", () => {
    assert.ok(js.includes("function makeUnipolarBar(cfg)"), "unipolar bar factory");
    assert.ok(js.includes('shape === "triangle"\n        ? \'<div data-pw="intensity-bar"></div>\''),
        "bar slot only for triangle; other polygon shapes keep sliders");
    assert.ok(js.includes('class="pw-unipolar-puck is-ring" data-flank="receptivity"'),
        "ring puck is receptivity");
    assert.ok(js.includes('class="pw-unipolar-puck is-disc" data-flank="advocacy"'),
        "disc puck is advocacy");
    assert.ok(css.includes(".pw button.pw-unipolar-puck.is-ring{width:42px"),
        "ring larger than disc, edge grabbable when coincident");
    assert.ok(css.includes(".pw button.pw-unipolar-puck.is-disc{width:28px"),
        "disc rides inside the ring");
    assert.ok(js.includes("Coincident/near-coincident: alternate so both stay reachable"),
        "coincident press alternates flanks");
    assert.ok(js.includes("function pickFlank(clientX)"),
        "bar press drags the nearer puck");
    assert.ok(js.includes("rated: shapeState[flank].rated !== false"),
        "unrated flank stays unrated, never invented neutral");
    assert.ok(js.includes('id: "intensity", label: "Intensity", min: -300, max: 300'),
        "triangle intensity range preserved");
});

test("discussed pole pulses continuously; tap stops, re-highlight re-pulses", () => {
    // Jason 2026-12-19 live: 3-cycle flash never seen on phone;
    // pole pulses AS LONG AS facilitator talks about it, only
    // currently-discussed poles, earlier highlights stay marked
    // but stop pulsing, tap opens reasons and stops the pulse.
    assert.ok(js.includes("function syncPoleFlash()"), "pole pulse sync");
    assert.ok(js.includes('el.classList.toggle("is-pole-flash", on)'),
        "current pole marked pulsing");
    assert.ok(js.includes("if (!st.current) return false;"),
        "only currently-discussed reasons pulse their pole");
    assert.ok(!js.includes('st.current || st.highlightState === "discussed"'),
        "earlier highlighted poles no longer pulse");
    assert.ok(js.includes("tap to see them"), "pulsing pole announces tap target");
    assert.ok(js.includes("poleFlashSeen[flashPole] = true"),
        "tapping the pulsing pole stops its pulse");
    assert.ok(js.includes("polePulseEpisode[k] !== current[k]"),
        "fresh highlight batch re-pulses even after a tap");
    assert.ok(js.includes("highlightSeq: st.highlightSeq != null ? st.highlightSeq : null"),
        "widget reads highlight batch sequence");
    const room = readFileSync("app/js/modules/10h-sentinel-room.js", "utf8");
    assert.ok(room.includes("highlightSeq: cur && cur.seq != null ? cur.seq : null"),
        "room exposes current highlight batch sequence, no new traffic");
    assert.ok(js.includes("if (typeof syncPoleFlash === \"function\") syncPoleFlash();"),
        "highlight refresh re-syncs pulse");
    assert.ok(css.includes("animation:pw-pole-flash 1.4s ease-in-out infinite"),
        "continuous pulse while discussed, not three cycles");
    assert.ok(!css.includes("animation:pw-pole-flash 1.1s ease-in-out 3"),
        "old 3-cycle flash gone");
    assert.ok(css.includes("@media (prefers-reduced-motion:reduce)"),
        "reduced motion gets static outline");
    assert.ok(js.includes("bucket: st.current ? 0"),
        "discussed reasons lifted to top of pole tip list");
});

test("All Reasons collapsed by default, trial not deletion", () => {
    const room = readFileSync("app/js/modules/10h-sentinel-room.js", "utf8");
    assert.ok(room.includes("<details data-room-all-reasons><summary"),
        "disclosure present, no open attribute by default");
    assert.ok(room.includes("collapsed by default (trial, Jason 2026-12-19)"),
        "trial labelled");
    assert.ok(room.includes("if (allReasons && allReasonsWasOpen && sameTopic) allReasons.open = true;"),
        "open state survives same-topic refresh only; new topic re-collapses");
});

test("exactly one intensity bar: sync creates once, never appends per draw", () => {
    // Live bug 2026-12-19: draw() -> syncIntensity() created and
    // appended a fresh bar every frame (20-30 sliders on phone).
    assert.ok(js.includes(
        "if (intensityBar) { intensityBar.sync(); return; }"),
        "syncIntensity early-returns once bar exists");
    assert.ok(js.includes('barSlot.innerHTML = "";'),
        "slot cleared before the single append");
    assert.equal((js.match(/appendChild\(intensityBar\.el\)/g) || []).length, 1,
        "one append site for the intensity bar");
    assert.equal((js.match(/makeUnipolarBar\(\{/g) || []).length, 1,
        "one unipolar bar construction site");
});

test("pole tap pins reasons, never drags rating puck", () => {
    // Live bug 2026-12-19: dedup stripped corner tip attributes,
    // corner tap fell through to stage drag and slung the puck.
    assert.ok(!js.includes('el.removeAttribute("data-tip-pole")'),
        "corner pole labels keep tip wiring");
    assert.ok(!js.includes('el.removeAttribute("data-tip-name")'),
        "corner pole labels keep tip name (stage drag guard)");
    assert.ok(js.includes(
        'e.target.closest("[data-tip-name]")) return; // pole label tap opens its tip'),
        "stage drag yields to pole taps, rating unchanged");
    assert.ok(js.includes("else show(true);"),
        "pole tap pins tip with that pole's reasons");
});

test("disc colour feedback kept, ring same family but subtler", () => {
    assert.ok(js.includes("interestColor(frac, 1)"),
        "advocacy disc full classic red-yellow-green response");
    assert.ok(js.includes("interestColor(frac, 0.55)"),
        "receptivity ring same scale, subtler amplitude");
    assert.ok(js.includes("curious: [215, 189, 85]") &&
        js.includes("positive: [61, 168, 116]") &&
        js.includes("negative: [189, 79, 81]"),
        "existing slider colour stops reused, no new palette");
    assert.ok(js.includes("el.style.borderColor = interestColor(ifrac, 0.55)"),
        "triangle ring matches bar ring colour");
    assert.ok(js.includes("puck.style.borderColor"),
        "ring feedback is stroke colour, disc/ring distinction kept");
});

test("gradient bar; puck and triangle marker share gradient colour", () => {
    assert.ok(css.includes(
        ".pw-unipolar-track::before") &&
        css.includes("linear-gradient(90deg,var(--red-deep),var(--curious),var(--green-deep))"),
        "bar itself is red-yellow-green gradient scale");
    assert.ok(!js.includes('ctx.fillStyle = "#000"'),
        "triangle pole-coloured at all times, never black at rest");
    assert.ok(js.includes("el.style.borderWidth"),
        "receptivity ring thickness scales subtly");
});

test("triangle shading follows active/last-active puck", () => {
    assert.ok(js.includes('var shadeFlank = "advocacy"'));
    assert.ok(js.includes("shapeState[shadeFlank].intensity"),
        "shading intensity from active flank");
    assert.ok((js.match(/shadeFlank = (flank|drag\.flank);/g) || []).length >= 2,
        "bar and triangle drag both switch shading flank");
    assert.ok(js.includes('shadeFlank === "receptivity" ? 0.4 : 0.72'),
        "receptivity shading subtler than advocacy");
});

test("outside-shape drag scrolls; only inside-shape drag rates", () => {
    // Jason 2026-12-19: dragging thumb down the placard outside
    // the triangle must scroll, not control the puck.
    assert.ok(js.includes('<div class="pw-shape-hit" aria-hidden="true"></div>'),
        "shape hit layer in stage template");
    assert.ok(js.includes("hit.style.clipPath = \"polygon(\""),
        "hit layer clipped to the shape itself");
    assert.ok(js.includes("pts = triVertices()") &&
        js.includes("pts = radarVertices()") &&
        js.includes("var sq = compassSquare()"),
        "triangle, radar and compass all clipped to their shape");
    assert.ok(css.includes(".pw-shape-hit{position:absolute;inset:0;z-index:1;touch-action:none"),
        "inside shape: drag owns the touch");
    assert.ok(css.includes(".pw-stage{position:relative;width:min(540px,100%);margin:0 auto;touch-action:pan-y"),
        "stage outside shape: vertical scroll");
    assert.ok(css.includes(".pw-stage canvas{display:block;width:100%;height:auto;touch-action:pan-y}"),
        "canvas outside shape: vertical scroll");
    assert.ok(js.includes('!e.target.closest(".pw-shape-hit,.pw-puck")) return;'),
        "startDrag refuses outside-shape presses: no capture/preventDefault");
    assert.ok(css.includes(".pw-xs-stage{position:relative;height:44px;overflow:visible;touch-action:pan-y"),
        "cross-slider stage outside track/puck scrolls too");
    assert.ok(css.includes(".pw-xs-track{position:absolute;left:var(--track-inset);right:var(--track-inset);top:50%;height:8px;transform:translateY(-50%);z-index:3;") &&
        css.includes("touch-action:none;cursor:pointer;overflow:visible}"),
        "cross track itself still owns its drag");
});
