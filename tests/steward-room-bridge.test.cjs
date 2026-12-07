const { readFileSync } = require("node:fs");
const vm = require("node:vm");
const assert = require("node:assert/strict");

// Pins the Steward room queued-intent bridge in view-nav/02-view-menu.js
// (2026-12-06 retest follow-up): a click on the Sentinel room button
// before the lazy feature pack binds its handler must be queued and
// completed when the pack lands; a failed load must surface visibly.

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

const src = readFileSync("app/js/view-nav/02-view-menu.js", "utf8");
const NAMES = ["stewardRoomBtn", "stewardRoomHandlerReady", "stewardRoomStatus",
    "stewardRoomPaint", "stewardRoomLoadFailed", "stewardRoomFlush", "onStewardRoomClick"];
const code = NAMES.map(n => extractFunction(src, n)).join("\n");

function makeWorld(loaderImpl) {
    const listeners = {};
    const btn = {
        textContent: "Open Scene Steward room",
        disabled: false,
        onclick: null,
        addEventListener: (ev, fn) => { listeners[ev] = fn; },
    };
    const status = { textContent: "" };
    const safetyDlg = { open: true };
    const elements = { gwOpenStewardRoom: btn, gwGuideStatus: status };
    const ctx = {
        window: { __sxLoadFeatures: loaderImpl },
        SexcapadesRuntime: { DOM: { byId: id => elements[id] || null } },
        __sxErrLog: () => {},
        safetyDlg,
        setTimeout: (fn) => { fn(); return 0; },
        Error,
        Promise,
        console,
    };
    ctx.globalThis = ctx;
    vm.createContext(ctx);
    vm.runInContext("var stewardRoomIntent = false;\nvar stewardRoomBtnLabel = null;\nvar stewardRoomFlushWaits = 0;\n" + code, ctx);
    listeners.click = ctx.onStewardRoomClick; // boot binds this via addEventListener
    // Simulate a browser click: capture listener (bridge) runs, then the
    // onclick property handler if one is assigned.
    const click = () => { if (btn.disabled) return; if (listeners.click) listeners.click(); if (typeof btn.onclick === "function") btn.onclick(); };
    return { ctx, btn, status, safetyDlg, click, listeners };
}

const tick = () => new Promise(r => setImmediate(r));

(async () => {
    // 1. Deferred pack: click is queued, completed on load, no 2nd click.
    {
        let resolveLoader;
        let roomOpens = 0;
        const world = makeWorld(() => new Promise(res => { resolveLoader = () => { world.btn.onclick = () => { roomOpens++; }; res(true); }; }));
        world.click();
        assert.equal(world.btn.disabled, true, "button shows loading state while pack loads");
        assert.match(world.btn.textContent, /Loading/);
        assert.equal(roomOpens, 0, "room not opened before pack lands");
        resolveLoader();
        await tick(); await tick();
        assert.equal(roomOpens, 1, "queued intent opens the room exactly once when the pack lands");
        assert.equal(world.btn.disabled, false, "button restored after flush");
        assert.equal(world.btn.textContent, "Open Scene Steward room");
    }
    // 2. Pack already loaded: bridge steps aside, handler owns the click.
    {
        let roomOpens = 0;
        const world = makeWorld(() => Promise.resolve(true));
        world.btn.onclick = () => { roomOpens++; };
        world.click();
        await tick();
        assert.equal(roomOpens, 1, "normal path opens via the pack handler");
        assert.equal(world.btn.disabled, false, "bridge never disables the button on the normal path");
    }
    // 3. Failing pack: visible failure + retry label, nothing swallowed.
    {
        const world = makeWorld(() => Promise.reject(new Error("boom")));
        world.click();
        await tick(); await tick();
        assert.equal(world.btn.disabled, false, "button re-enabled after failure");
        assert.match(world.btn.textContent, /tap to retry/, "button offers retry after failure");
        assert.match(world.status.textContent, /could not be loaded/, "failure is named in the status line");
    }
    // 4. User leaves Sentinel while loading: intent is dropped.
    {
        let resolveLoader;
        let roomOpens = 0;
        const world = makeWorld(() => new Promise(res => { resolveLoader = () => { world.btn.onclick = () => { roomOpens++; }; res(true); }; }));
        world.click();
        world.safetyDlg.open = false;
        resolveLoader();
        await tick(); await tick();
        assert.equal(roomOpens, 0, "intent dropped when the originating view is gone");
        assert.equal(world.btn.disabled, false, "button restored after dropped intent");
    }
    console.log("steward-room-bridge: all assertions passed");
})().catch(e => { console.error(e); process.exit(1); });
