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
const { roomSource } = require("./helpers/family-source.cjs");
const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");

const js = readFileSync("site-tree/public_html/widgets/placard-widget.js", "utf8");
const css = readFileSync("site-tree/public_html/widgets/placard-widget.css", "utf8");

test("reasons live only in the pole tap overlay", () => {
    // Jason 2026-12-19 triple-duplication cut: no per-pole lists
    // under the widget, no All Reasons — pole tap window only.
    assert.ok(!js.includes("buildPoleReasons"), "per-pole reason lists cut");
    assert.ok(!js.includes('data-pw="pole-reasons"'), "pole-reasons slot cut");
    assert.ok(!css.includes(".pw-pole-reason-group"), "pole reason group styles cut");
    assert.ok(js.includes('tip.classList.toggle("pw-tip--overlay", overlay)'),
        "pinned reasons take over near-full-screen");
    assert.ok(css.includes(".pw .pw-tip--overlay{position:fixed;top:12px;bottom:12px;left:50%"),
        "overlay clamped in viewport, covering widget");
    // Desktop hover window (Jason, 2026-12-19 evening): large,
    // fixed, fully on-screen, legend out of the body, flank
    // toggle instead of stacked advocacy-then-receptivity.
    assert.ok(css.includes(".pw .pw-tip--reasons{position:fixed;left:50%;top:12px"),
        "hover reasons window fixed + viewport-clamped, every pole");
    assert.ok(css.includes("width:min(760px,calc(100vw - 24px))"),
        "hover window big enough to contain the reasons");
    assert.ok(css.includes("max-height:calc(100dvh - 24px)"),
        "hover window near-full height, never half off screen");
    assert.ok(!css.includes("max-height:min(30vh,240px)"),
        "cramped 240px scroll region gone");
    assert.ok(!js.includes('legend.className = "pw-tip-reasons-legend"'),
        "legend not rendered in the window body");
    assert.ok(js.includes("tipName.title ="),
        "legend lives in hover tip over the pole name");
    assert.ok(js.includes('toggle.className = "pw-tip-flanks"'),
        "advocacy/receptivity flank toggle, desktop + mobile");
    assert.ok(js.includes("data-tip-flank-toggle"),
        "flank toggle switches the shown flank");
    assert.ok(js.includes("tipState.flank = fl"),
        "opens on the flank being discussed");
    assert.ok(css.includes(".pw .pw-tip--overlay .pw-tip-reasons-list{grid-row:3;max-height:none;min-height:0;overflow-y:auto;overscroll-behavior:contain;-webkit-overflow-scrolling:touch;touch-action:pan-y"),
        "overlay list scrolls internally on touch");
    assert.ok(css.includes(".pw .pw-tip--overlay .pw-tip-reasons-slot{display:grid;min-height:0"),
        "reasons slot can shrink so the list, not the overlay, scrolls");
    assert.ok(css.includes('grid-template-areas:"name close" "reasons reasons"'),
        "overlay rows: heading then reasons, no definition row");
    assert.ok(css.includes("height:calc(100dvh - 24px);max-height:calc(100dvh - 24px);overflow:hidden;touch-action:pan-y"),
        "overlay clamped to viewport for every pole");
    assert.ok(css.includes(".pw .pw-tip--overlay .pw-tip-def,.pw .pw-tip--overlay .pw-tip-reasons-legend{display:none}"),
        "explanatory text out of overlay");
    assert.ok(css.includes(".pw .pw-tip--reasons .pw-tip-def{display:none}"),
        "explanatory text out of desktop hover window too");
    assert.ok(js.includes("ev.clientY - tipPress.y) > 12"),
        "scroll drag is not a tap: no dismiss/tag after scrolling");
    assert.ok(js.includes('!ev.target.closest("button")) hideTip();'),
        "tap overlay surface to dismiss");
    assert.ok(js.includes('[["advocacy", flankLabels.advocacy],'),
        "advocacy and receptivity reasons both shown");
    assert.ok(js.includes("syncPoleFlash();"), "pulse sync on mount");
});

test("disabled widget: only rating controls dead, poles live", () => {
    // Host console (Jason 2026-12-19): puck + intensity bar
    // grayed/disabled; poles, pulse, reasons overlay live.
    assert.ok(!js.includes("root.inert = true"), "whole widget no longer inert");
    assert.ok(js.includes('root.querySelectorAll(".pw-puck,.pw-unipolar-puck,input[type=\\"range\\"]")'),
        "pucks and sliders disabled");
    assert.ok(css.includes(".pw-disabled .pw-puck,.pw-disabled .pw-unipolar"),
        "only puck/bar grayed");
    assert.ok(!css.includes(".pw-disabled{opacity:.55}"),
        "whole widget no longer dimmed");
    assert.ok(js.includes('opts.disabled ? " — read-only on this device"'),
        "host reasons overlay read-only, no tagging");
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
    assert.ok(js.includes('el.addEventListener("pointerdown", function (ev) {') &&
        js.includes('if (ev.pointerType === "touch") touchPressAt = Date.now();\n      ev.stopPropagation();'),
        "label press not swallowed by drag surfaces; touch press recorded so compat hover cannot steal the tap (2026-12-20)");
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
    assert.ok(!js.includes("alternate so both stay reachable"),
        "no alternate-on-coincident; sticky selection decides (m99)");
    assert.ok(!js.includes("function pickFlank(clientX)"), "no proximity flank pick (m99 sticky selection)");
    assert.ok(js.includes("startDrag(e, selectedFlank)"),
        "bar press drags the selected flank only");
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
    const room = roomSource();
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

test("All Reasons disclosure cut; running discussed list (m107) and signal button remain", () => {
    const room = roomSource(); // seam 3: agenda/focus moved out
    assert.ok(!room.includes("<details data-room-all-reasons>"),
        "All Reasons section cut, trial over");
    assert.ok(room.includes("data-room-reason-list"),
        "m107 (2026-12-26) restored single running Reasons list");
    assert.ok(room.includes("data-room-signal-reasons"),
        "Signal Steward consent button remains");
    assert.ok(room.includes("reasons live in their pole tips"),
        "Sage prompt matches pole tips + m107 running list");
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
