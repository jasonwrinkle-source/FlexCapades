const { readFileSync } = require("node:fs");
const vm = require("node:vm");
const assert = require("node:assert/strict");

// Option B regression pin (2026-12-07, Gemineigh's packaged-QA HOLD
// on the three-refactor merge): the lazy Scribe pack timing broke
// Scene Setter. 05d-scene-setter.js sat in core while 20+ helpers it
// calls synchronously had moved into data-scribe.js behind
// sxPackStub, which returns a Promise before the pack loads — so
// sxSetterOperationDefault() read Boolean(Promise) === true and
// silently flipped the play genre into moderation ("minus") mode,
// and string/object helpers coerced to "[object Promise]" / Promise
// objects in prompts. Option B moves 05d into the Scribe pack and
// gates every core Setter entry point on sxLoadScribe(). These
// tests pin that shape so the defect cannot quietly return.

function extractFunction(src, name) {
    const marker = `function ${name}(`;
    const start = src.indexOf(marker);
    assert.ok(start >= 0, `Could not find ${marker}`);
    let p = src.indexOf("(", start), pDepth = 0;
    for (; p < src.length; p++) {
        if (src[p] === "(") pDepth++;
        else if (src[p] === ")") { pDepth--; if (pDepth === 0) break; }
    }
    let i = src.indexOf("{", p);
    assert.ok(i >= 0, `Could not find opening brace for ${name}`);
    let depth = 0, inStr = null, esc = false;
    for (; i < src.length; i++) {
        const ch = src[i];
        if (inStr) {
            if (esc) { esc = false; continue; }
            if (ch === "\\") { esc = true; continue; }
            if (ch === inStr) inStr = null;
            continue;
        }
        if (ch === '"' || ch === "'" || ch === "`") { inStr = ch; continue; }
        if (ch === "/" && src[i + 1] === "/") { i = src.indexOf("\n", i); if (i < 0) break; continue; }
        if (ch === "/" && src[i + 1] === "*") { i = src.indexOf("*/", i + 2) + 1; if (i <= 0) break; continue; }
        if (ch === "{") depth++;
        else if (ch === "}") {
            depth--;
            if (depth === 0) return src.slice(start, i + 1);
        }
    }
    throw new Error(`Unterminated function ${name}`);
}

const buildPy = readFileSync("app/data/build-bundle.py", "utf8");
const bridgeSrc = readFileSync("app/js/modules/02a1-pack-bridge.js", "utf8");
const loaderSrc = readFileSync("app/js/modules/01c-feature-loader.js", "utf8");
const setterSrc = readFileSync("app/js/modules/05d-scene-setter.js", "utf8");
const scribeSrc = readFileSync("app/js/modules/05b-scribe.js", "utf8");
const exportSrc = readFileSync("app/js/modules/06d1-export-dialog.js", "utf8");
const compatSrc = readFileSync("app/js/modules/05-compatibility.js", "utf8");
const bootstrap = readFileSync("app/data/data-bootstrap.js", "utf8");
const scribePack = readFileSync("app/data/data-scribe.js", "utf8");

// 1. The Setter module ships in the Scribe pack, not in core.
const scribeParts = buildPy.match(/SCRIBE_PARTS = \[([^\]]*)\]/);
assert.ok(scribeParts && scribeParts[1].includes('"05d-scene-setter.js"'),
    "SCRIBE_PARTS must include 05d-scene-setter.js (Option B)");
assert.ok(scribePack.includes("function sxSceneNegotiationData("),
    "data-scribe.js must carry the real Setter implementation");
assert.ok(!bootstrap.includes("function sxSceneNegotiationData("),
    "data-bootstrap.js must NOT carry the Setter implementation");
assert.ok(!bootstrap.includes("function sxStoreSceneGuide("),
    "data-bootstrap.js must NOT carry sxStoreSceneGuide's implementation");
assert.ok(scribePack.includes("function sxStoreSceneGuide("),
    "data-scribe.js must carry sxStoreSceneGuide");

// 2. Core-referenced Setter names are pack-shared and stub-bridged:
//    the pack transform can assign them, and core holds only the
//    load-and-reinvoke safety net, never a synchronous value reader.
for (const name of ["sxSceneCastPrefs", "sxSceneNegotiationData", "sxListItemMarkup",
    "sxWriterStamp", "playGuidePromptText", "setterParticipantIds",
    "sxSetterModerationData", "sxSetterModerationPanelHtml",
    "sxStoreSceneGuide", "sxSkinDownloadPrefix"]) {
    assert.ok(buildPy.includes(`"${name}"`), `PACK_SHARED_FUNCTIONS must list ${name}`);
    assert.ok(bridgeSrc.includes(`var ${name} = sxPackStub(`),
        `02a1 bridge must predeclare ${name} as a pack stub`);
}

// 3. The exact defect line, composed inside the pack: with both
//    functions real (same pack scope), the genre answer is a boolean
//    decision — play genre defaults to "cross", moderation to
//    "minus". Against a Promise-returning stub this returned "minus"
//    for every skin.
const genreCtx = { window: { SX: { SX_SETTER: { genre: "play" }, sxErrLog: () => {} } } };
vm.createContext(genreCtx);
vm.runInContext(extractFunction(scribeSrc, "sxSetterIsModeration"), genreCtx);
vm.runInContext(extractFunction(setterSrc, "sxSetterOperationDefault"), genreCtx);
assert.equal(genreCtx.sxSetterOperationDefault(), "cross",
    "play genre must default to cross (Communion), never flip to minus");
genreCtx.window.SX.SX_SETTER = { genre: "moderation" };
assert.equal(genreCtx.sxSetterOperationDefault(), "minus",
    "moderation genre must default to minus (Circle Minus)");
genreCtx.window.SX.SX_SETTER = null;
assert.equal(genreCtx.sxSetterOperationDefault(), "cross",
    "a missing Setter spec reads as play, as before");

// 4. The core-safe zero-arg operation bridge (01c): before the pack
//    loads, window.SX.sxSetterOperation answers the genre default
//    synchronously — no Promise, no flip. Once the pack registers
//    the real function, the bridge must not overwrite it.
const bridgeStart = loaderSrc.indexOf("if (typeof window.SX.sxSetterOperation !== \"function\")");
assert.ok(bridgeStart >= 0, "01c must carry the core-safe sxSetterOperation bridge");
const bridgeEnd = loaderSrc.indexOf("\n}\n", bridgeStart) + 3;
assert.ok(bridgeEnd > bridgeStart, "01c bridge block must be extractable");
const bridgeCode = loaderSrc.slice(bridgeStart, bridgeEnd);
const opCtx = { window: { SX: { SX_SETTER: { genre: "play" } } } };
vm.createContext(opCtx);
vm.runInContext(bridgeCode, opCtx);
assert.equal(typeof opCtx.window.SX.sxSetterOperation, "function");
assert.equal(opCtx.window.SX.sxSetterOperation(), "cross",
    "pre-pack sxSetterOperation() must answer cross on the play genre");
opCtx.window.SX.SX_SETTER = { genre: "moderation" };
assert.equal(opCtx.window.SX.sxSetterOperation(), "minus",
    "pre-pack sxSetterOperation() must answer minus on the moderation genre");
const realOp = () => "straight";
opCtx.window.SX.sxSetterOperation = realOp;
vm.runInContext(bridgeCode, opCtx);
assert.equal(opCtx.window.SX.sxSetterOperation, realOp,
    "the bridge must never overwrite the pack's real sxSetterOperation");

// 5. Entry-point gates: the Setter open handler awaits the pack
//    before its first synchronous compose; the Setter->Scribe bridge
//    queues behind the pack load instead of composing against stubs.
const openIdx = exportSrc.indexOf('e.byId("openNegotiation")');
assert.ok(openIdx >= 0);
const openSegment = exportSrc.slice(openIdx, openIdx + 4000);
assert.ok(openSegment.includes('addEventListener("click", async function()'),
    "the Setter open handler must be async (pack gate)");
const gateIdx = openSegment.indexOf("await window.SX.sxLoadScribe()");
const composeIdx = openSegment.indexOf("sxSceneNegotiationData(t)");
assert.ok(gateIdx >= 0 && composeIdx > gateIdx,
    "the Setter open handler must await sxLoadScribe() before composing");
const bridgeIdx = compatSrc.indexOf("window.SX.sxSendGuideToScribe = function");
assert.ok(bridgeIdx >= 0);
const bridgeSegment = compatSrc.slice(bridgeIdx, bridgeIdx + 3000);
assert.ok(bridgeSegment.includes('sxPackLoaded("scribe")') && bridgeSegment.includes("sxLoadScribe().then("),
    "the Setter->Scribe bridge must queue behind the pack load when it has not landed");

// 6. Scribe dialog-open pack gate (2026-12-07, owner report):
//    the dialog-open path populated the dialog synchronously
//    through pack load-stubs, so a first click within a couple of
//    seconds of boot showed "[object Promise]" cast text and a
//    wrong default operation (a Promise is truthy, so the
//    discussion check defaulted to full_arc). sxOpenScribeChoice
//    must await the Scribe pack before populating, and a failed
//    load must open the dialog with a visible failure status
//    instead of a half-populated dialog.
const openChoiceIdx = compatSrc.indexOf("async function sxOpenScribeChoice(");
assert.ok(openChoiceIdx >= 0, "sxOpenScribeChoice must be async (pack gate)");
const openChoiceSegment = compatSrc.slice(openChoiceIdx, openChoiceIdx + 800);
assert.ok(openChoiceSegment.includes("await window.SX.sxLoadScribe()"),
    "sxOpenScribeChoice must await sxLoadScribe() before populating");
assert.ok(openChoiceSegment.includes("sxOpenScribeChoiceLoadFailed"),
    "a failed pack load must open the dialog with a visible failure status");
assert.ok(openChoiceSegment.includes("sxOpenScribeChoiceReady"),
    "sxOpenScribeChoice must delegate to the ready body after the pack lands");
const failedIdx = compatSrc.indexOf("function sxOpenScribeChoiceLoadFailed(");
assert.ok(failedIdx >= 0, "the load-failed path must exist");
const failedSegment = compatSrc.slice(failedIdx, failedIdx + 2000);
assert.ok(failedSegment.includes('e.byId("scribeLoadStatus")') && failedSegment.includes("hidden = false"),
    "the failure path must unhide the load status element");
assert.ok(failedSegment.includes('e.byId("generateScribePrompt")') && failedSegment.includes("disabled = true"),
    "the failure path must disable the Prompt button");
const viewsSrc = readFileSync("app/html/03-views.html", "utf8");
assert.ok(viewsSrc.includes('id="scribeLoadStatus"'),
    "03-views.html must carry the scribeLoadStatus element");
const readyIdx = compatSrc.indexOf("function sxOpenScribeChoiceReady(");
assert.ok(readyIdx >= 0, "the ready body must exist");
const readySegment = compatSrc.slice(readyIdx, readyIdx + 1500);
assert.ok(readySegment.includes('e.byId("scribeLoadStatus")') && readySegment.includes("hidden = true"),
    "a successful open must clear the failure status");
assert.ok(readySegment.includes("disabled = false"),
    "a successful open must re-enable the generate buttons");

console.log("PASS: Setter pack timing (Option B) — module in pack, genre defaults exact, entry points gated, Scribe dialog-open gated");
