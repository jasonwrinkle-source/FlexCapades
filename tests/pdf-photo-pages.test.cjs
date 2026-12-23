// PDF attached pics as pages (owner ruling 2026-12-18): selected
// profile photos render as visible pages after the map page, not
// only as embedded payload/attachment data. Profile-info-off
// exports carry no photo pages.
const { readFileSync } = require("node:fs");
const vm = require("node:vm");
const assert = require("node:assert/strict");

const src = (readFileSync("app/js/modules/06aa-export-pdf-png.js", "utf8") + readFileSync("app/js/modules/06ab-export-card-hypermap.js", "utf8"));
const dialog = (readFileSync("app/js/modules/06d1a-export-dialog-opener.js", "utf8") + readFileSync("app/js/modules/06d1b-export-pasteback-viewer-crop.js", "utf8"));

function extractAsync(src, name) {
    const marker = `async function ${name}(`;
    const start = src.indexOf(marker);
    assert.ok(start >= 0, `missing ${name}`);
    let i = src.indexOf("{", start), depth = 0, inStr = null, esc = false;
    for (; i < src.length; i++) {
        const ch = src[i];
        if (inStr) {
            if (esc) { esc = false; continue; }
            if (ch === "\\") { esc = true; continue; }
            if (ch === inStr) inStr = null;
            continue;
        }
        if (ch === '"' || ch === "'" || ch === "`") inStr = ch;
        else if (ch === "{") depth++;
        else if (ch === "}" && --depth === 0) return src.slice(start, i + 1);
    }
    throw new Error("unbalanced " + name);
}

function harness() {
    const calls = { pages: 0, images: [], texts: [] };
    const pdfDoc = {
        addPage() { calls.pages++; },
        setFillColor() {}, rect() {}, setFont() {}, setFontSize() {}, setTextColor() {},
        addImage(data, fmt, x, y, w, h) { calls.images.push({ fmt, w, h }); },
        text(t) { calls.texts.push(t); }
    };
    const ctx = {
        window: { SX: { sxErrLog() {} } },
        dt: { p1: [
            { data: "data:image/png;base64,AA", width: 800, height: 600 },
            { data: "data:image/webp;base64,BB", width: 400, height: 900 }
        ] },
        wt: { p1: "Jason" },
        sxClonePhotoRecords: (r) => (r || []).map((e) => Object.assign({}, e)),
        sxIsGeneratedAvatarData: () => false,
        sxLoadImageSrc: async (data) => data.includes("AA")
            ? { naturalWidth: 800, naturalHeight: 600 }
            : { naturalWidth: 400, naturalHeight: 900 },
        document: { createElement: () => ({
            width: 0, height: 0,
            getContext: () => ({ fillStyle: "", fillRect() {}, drawImage() {} }),
            toDataURL: () => "data:image/jpeg;base64,ZZ"
        }) },
        Set, Math, Number, Array, String
    };
    vm.createContext(ctx);
    vm.runInContext(extractAsync(src, "apPhotoPages"), ctx);
    return { ctx, pdfDoc, calls };
}

(async () => {
    // All attached photos become pages when profile info included.
    let { ctx, pdfDoc, calls } = harness();
    let added = await ctx.apPhotoPages(pdfDoc, "p1", true, null, 210);
    assert.equal(added, 2);
    assert.equal(calls.pages, 2);
    assert.equal(calls.images.length, 2);
    assert.ok(calls.images.every((im) => im.fmt === "JPEG" && im.w <= 190 && im.h <= 180));
    assert.match(calls.texts[0], /Jason — attached photo 1 of 2/);

    // Selection honored: only index 1.
    ({ ctx, pdfDoc, calls } = harness());
    added = await ctx.apPhotoPages(pdfDoc, "p1", true, [1], 210);
    assert.equal(added, 1);
    assert.equal(calls.pages, 1);

    // Profile info off: no photo pages leak.
    ({ ctx, pdfDoc, calls } = harness());
    added = await ctx.apPhotoPages(pdfDoc, "p1", false, null, 210);
    assert.equal(added, 0);
    assert.equal(calls.pages, 0);

    // Wiring: every PDF path passes the photo selection through.
    assert.match(src, /sxDrawMapPdfBlob\(o, e, i, a, t\.allowedIds, t\.photoIndices, t\.viewUntil\)/);
    assert.match(src, /sxDrawMapPdfBlob\(g, n, s, l, i\.allowedIds, i\.photoIndices\)/);
    assert.match(dialog, /n\.allowedIds, n\.photoIndices\)/);
    assert.match(src, /sexcapadesPdfPhotoPages = photoPages/);

    console.log("pdf-photo-pages: ok");
})().catch((e) => { console.error(e); process.exit(1); });
