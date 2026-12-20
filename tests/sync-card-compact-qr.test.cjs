// Sync-card back-QR compact encoder regression tests (2026-12-13).
// The v7 encoder carried only numeric give/receive entries and
// silently dropped stance advocacy/receptivity, pole-keyed, line,
// and bare-number ratings (16.6% of sample entries survived).
// Compact v8 carries every shape; v7 payloads still decode.
const { readFileSync, readdirSync } = require("node:fs");
const vm = require("node:vm");
const zlib = require("node:zlib");
const assert = require("node:assert/strict");

function extractFunction(src, name) {
    const marker = `function ${name}(`;
    const start = src.indexOf(marker);
    assert.ok(start >= 0, `Could not find ${marker}`);
    let p = src.indexOf("(", start), pDepth = 0;
    for (; p < src.length; p++) {
        if (src[p] === "(") pDepth++;
        else if (src[p] === ")") { pDepth--; if (pDepth === 0) break; }
    }
    let i = src.indexOf("{", p), depth = 0, inStr = null, esc = false;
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
        else if (ch === "}") { depth--; if (depth === 0) return src.slice(start, i + 1); }
    }
    throw new Error(`Unterminated function ${name}`);
}

const syncCardSrc = readFileSync("app/js/modules/06c0-sync-card.js", "utf8");
const shareSrc = readFileSync("app/js/modules/05c-share-qr.js", "utf8");
const compactStart = syncCardSrc.indexOf('if ("compact" === e) return this.validate("compact", function(');
assert.ok(compactStart >= 0, "compact serializer located");
const compactFnStart = syncCardSrc.indexOf("function(", compactStart);
let ci = syncCardSrc.indexOf("{", compactFnStart), cDepth = 0;
for (; ci < syncCardSrc.length; ci++) {
    if (syncCardSrc[ci] === "{") cDepth++;
    else if (syncCardSrc[ci] === "}") { cDepth--; if (cDepth === 0) break; }
}
const compactFnSrc = "var compactSerialize = " + syncCardSrc.slice(compactFnStart, ci + 1) + ";";
const decodeSrc = extractFunction(shareSrc, "sxDecodeQrProfile");

const pid = "p1";
function makeCtx(cu, catalog, ratings, actuals = null, veilPass = () => true) {
    const ctx = vm.createContext({
        window: { SX: { SX_SKIN_TOPICS: catalog } },
        Vw: {},
        cu,
        hu: new Map(cu.map((id, i) => [id, i])),
        isCatId: id => String(id || "").startsWith("cat-"),
        sxVeilFilterAllowedIds: (p, allowed) => allowed,
        sxTopicPassesVeil: veilPass,
        // Mirrors the layer contract: QR emits only when explicitly
        // included, within allowedIds and Veil scope.
        sxActualAttach: (payload, pid, options) => {
            if (!actuals || options.mode !== "qr" || options.includeActual !== true) return payload;
            const map = {};
            for (const [id, v] of Object.entries(actuals))
                if (options.allowedIds.has(id) && options.passesVeil(id) === true) map[id] = v;
            if (Object.keys(map).length) payload.actualRatings = map;
            return payload;
        },
        sxNormalizeContactRecord: () => ({}),
        sxCountFilledContacts: () => 0,
        sxNormalizeGenders: () => [],
        sxNormalizeOrientations: () => [],
        sxNormalizeRoles: () => [],
        sxNormalizeSelfLabels: () => [],
        sxSelfLabels: {},
        sxNormalizeAgeText: () => "",
        sxNormalizeLocationText: () => "",
        sxClampVeilLevel: v => Number(v) || 0,
        sxNormalizeTimers: () => ({}),
        sxNoteStringsFailSafe: () => [],
        sxCreateImportedTopic: (store, label, parentId) => {
            const id = "child-" + label;
            store[id] = { id, label, parentId };
            return store[id];
        },
        vt: { [pid]: ratings },
        Qe: { [pid]: {} }, Je: { [pid]: {} }, et: { [pid]: {} }, tt: { [pid]: {} },
        at: { [pid]: {} }, ut: { [pid]: {} }, rt: { [pid]: [] }, pz: { [pid]: "" },
        ot: { [pid]: [] }, st: { [pid]: [] }, lt: { [pid]: "" }, ct: { [pid]: "" },
        nt: { [pid]: "" }, it: { [pid]: "" }, mt: { [pid]: {} },
        vpt: { [pid]: 0 }, vht: { [pid]: false }, wt: { [pid]: "Tester" }
    });
    vm.runInContext(compactFnSrc + "\n" + decodeSrc, ctx);
    return ctx;
}
const plain = o => JSON.parse(JSON.stringify(o));

// 1. Every rating shape roundtrips.
const catalog = [
    { id: "tStance", poles: [{ key: "representational" }, { key: "abstract" }, { key: "stylized" }] },
    { id: "tFlat", poles: [{ key: "game-master" }, { key: "player" }, { key: "rotating" }] },
    { id: "tPlace", poles: [{ key: "lead" }, { key: "follow" }] },
    { id: "tOikos", poles: [{ key: "own" }, { key: "rent" }] }
];
const cu = ["cat-x", "tStance", "tFlat", "tPlace", "tOikos", "tGR", "tBare", "tLine", "tMixed", "tUnknown"];
const ratings = {
    tStance: {
        advocacy: { representational: 85, abstract: -70, stylized: -55, intensity: 85 },
        receptivity: { representational: 38, abstract: -32, stylized: -25, intensity: 38 }
    },
    tFlat: { "game-master": 100, player: 15, rotating: 20 },
    tPlace: { give: { lead: 70, follow: -20, intensity: 70 }, receive: { lead: -10, follow: 60, intensity: 60 } },
    tOikos: {
        advocacy: { own: 80, rent: -60, intensity: 80 },
        receptivity: { own: 24, rent: -18, intensity: 24 },
        openness: 0.3
    },
    tGR: { give: 90, receive: -40 },
    tBare: 95,
    tLine: { line: -85 },
    tMixed: { give: 50, advocacy: { representational: 10, abstract: 20, stylized: -5, intensity: 20 } },
    tUnknown: { "not-a-declared-pole": 42, other: -7 }
};
let ctx = makeCtx(cu, catalog, ratings);
const allowed = new Set(cu);
const enc = ctx.compactSerialize(pid, allowed, true, false, false);
assert.equal(enc.v, 8, "compact payload is v8");
const dec = ctx.sxDecodeQrProfile(plain(enc), cu);
assert.deepEqual(plain(dec.ratings), ratings, "all rating shapes roundtrip exactly");

// 2. Veiled topics stay stripped in v8 (egress filter unchanged).
ctx = makeCtx(cu, catalog, ratings);
const encVeil = ctx.compactSerialize(pid, new Set(["tGR"]), true, false, false);
const decVeil = ctx.sxDecodeQrProfile(plain(encVeil), cu);
assert.deepEqual(plain(decVeil.ratings), { tGR: { give: 90, receive: -40 } }, "Veil-allowed set still bounds compact egress");

// 3. Old v7 payloads still decode; a null flank no longer imports as 0.
ctx = makeCtx(cu, catalog, {});
const legacy = ctx.sxDecodeQrProfile({ a: "capades", v: 7, n: "Old", r: [[5, 80, null], [6, null, 30]] }, cu);
assert.deepEqual(plain(legacy.ratings), { tGR: { give: 80 }, tBare: { receive: 30 } }, "v7 card imports, null flank stays absent");

// 4. Corpus: every bundled sample roundtrips losslessly and the
// deflated compact payload fits the back-QR ceiling (~2 KB).
let samples = 0, entries = 0, maxDeflated = 0;
for (const f of readdirSync("app/data/skins").filter(x => x.endsWith(".json"))) {
    const skin = JSON.parse(readFileSync("app/data/skins/" + f, "utf8"));
    const cat = [], ids = [];
    for (const c of skin.categories || []) {
        const all = [...(c.topics || []), ...(c.parentTopics || [])];
        for (const sub of c.subcategories || []) all.push(...(sub.topics || []), ...(sub.parentTopics || []));
        for (const t of all) if (t.id) { ids.push(t.id); cat.push({ id: t.id, poles: t.poles || [] }); }
    }
    for (const s of Object.values(skin.samples || {})) {
        const r = (s.payload || s).ratings || {};
        if (!Object.keys(r).length) continue;
        samples++; entries += Object.keys(r).length;
        const c2 = makeCtx(ids, cat, r);
        const e2 = c2.compactSerialize(pid, new Set(ids), false, false, true);
        const d2 = c2.sxDecodeQrProfile(plain(e2), ids);
        if (f === "responsacapades.json") {
            // Extra protection: real answers excluded from shared
            // artifacts by default; compact QR carries none.
            assert.deepEqual(plain(d2.ratings), {}, "responsacapades sample stripped at compact egress");
            continue;
        }
        assert.deepEqual(plain(d2.ratings), plain(r), `${f} sample roundtrips losslessly`);
        maxDeflated = Math.max(maxDeflated, zlib.deflateSync(JSON.stringify(e2)).length);
    }
}
assert.ok(samples >= 400, `corpus covers ${samples} samples`);
assert.ok(maxDeflated <= 2048, `largest deflated compact payload ${maxDeflated}B fits back-QR ceiling`);

// 5. Actual-experience placements (compact v9, owner-authorized
// 2026-12-13): ride only under the explicit control, Veil-scoped;
// absence stays absence; without actuals the payload stays v8.
const actuals = {
    tOikos: { anchorVersion: "actual-v1", position: { line: -100 } },
    tPlace: { anchorVersion: "actual-v1", position: { line: 0 } }
};
ctx = makeCtx(cu, catalog, ratings, actuals);
const encOff = ctx.compactSerialize(pid, allowed, true, false, false);
assert.equal(encOff.v, 8, "control off stays v8");
assert.equal(encOff.ac, undefined, "control off carries no actuals");
assert.equal(ctx.sxDecodeQrProfile(plain(encOff), cu).actualRatings, undefined, "absence stays absence");
const encOn = ctx.compactSerialize(pid, allowed, true, false, false, true);
assert.equal(encOn.v, 9, "actuals present emits v9");
const decOn = ctx.sxDecodeQrProfile(plain(encOn), cu);
assert.deepEqual(plain(decOn.actualRatings), actuals, "actuals roundtrip losslessly, zero preserved");
assert.deepEqual(plain(decOn.ratings), ratings, "ratings unaffected by actuals");
ctx = makeCtx(cu, catalog, ratings, actuals, id => id !== "tPlace");
const encVeilActual = ctx.compactSerialize(pid, allowed, true, false, false, true);
assert.deepEqual(plain(ctx.sxDecodeQrProfile(plain(encVeilActual), cu).actualRatings),
    { tOikos: actuals.tOikos }, "Veiled actual topic excluded");
ctx = makeCtx(cu, catalog, ratings, actuals);
const encBlind = ctx.compactSerialize(pid, allowed, true, true, false, true);
assert.equal(encBlind.ac, undefined, "blind card carries no actuals");
const encNone = ctx.compactSerialize(pid, allowed, true, false, false, true);
assert.equal(encNone.v, 9, "included actuals present");
// No actuals on the profile: control on still emits plain v8.
ctx = makeCtx(cu, catalog, ratings, {});
const encEmpty = ctx.compactSerialize(pid, allowed, true, false, false, true);
assert.equal(encEmpty.v, 8, "no actuals stays v8 even with control on");
assert.equal(encEmpty.ac, undefined);

console.log(`Sync-card compact QR v8/v9 tests passed (${samples} samples, ${entries} entries roundtrip; max deflated ${maxDeflated}B).`);
