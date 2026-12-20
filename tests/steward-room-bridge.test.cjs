const { readFileSync } = require("node:fs");
const vm = require("node:vm");
const assert = require("node:assert/strict");

// Pins the Steward room queued-intent bridge in view-nav/02-view-menu.js
// (2026-12-06 retest follow-up): a click on the Sentinel room button
// before the lazy feature pack binds its handler must be queued and
// completed when the pack lands; a failed load must surface visibly.
// Cancellation follow-up: the intent belongs to one Sentinel visit —
// leaving (by any path, Escape included) cancels it on the spot, and
// a monotonic epoch makes outstanding load callbacks stale so an old
// intent can neither complete nor fail under a later visit. The status
// line is cleared when the intent completes or is cancelled, so the
// "Loading…" notice never outlives the click that caused it.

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
    "stewardRoomPaint", "stewardRoomLoadFailed", "stewardRoomCancelIntent",
    "stewardRoomDeparture", "stewardRoomFlush", "onStewardRoomClick",
    "bindStewardRoomBridge"];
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
    // Sentinel dialog stub modelling the shared dialog helpers: the
    // view's open state lives on the `open` attribute, so every
    // departure (menu navigation, Escape, backdrop — all funnel
    // through closeDialog) removes it, and the bridge's
    // MutationObserver sees the change with its pre-change value.
    const observers = [];
    function FakeMutationObserver(cb) { this.cb = cb; }
    FakeMutationObserver.prototype.observe = function () { observers.push(this); };
    let dlgOpen = true;
    const dlgAttrs = { open: "" };
    function notifyObservers(records) {
        for (const o of observers) o.cb(records);
    }
    const safetyDlg = {
        get open() { return dlgOpen; },
        set open(v) {
            if (v && !dlgOpen) {
                dlgAttrs.open = ""; dlgOpen = true;
                notifyObservers([{ type: "attributes", attributeName: "open", oldValue: null }]);
            } else if (!v && dlgOpen) {
                delete dlgAttrs.open; dlgOpen = false;
                notifyObservers([{ type: "attributes", attributeName: "open", oldValue: "" }]);
            }
        },
        hasAttribute: (n) => Object.prototype.hasOwnProperty.call(dlgAttrs, n),
    };
    const elements = { gwOpenStewardRoom: btn, gwGuideStatus: status };
    const ctx = {
        window: { __sxLoadFeatures: loaderImpl, MutationObserver: FakeMutationObserver },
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
    vm.runInContext("var stewardRoomIntent = false;\nvar stewardRoomBtnLabel = null;\nvar stewardRoomFlushWaits = 0;\nvar stewardRoomEpoch = 0;\n" + code, ctx);
    ctx.bindStewardRoomBridge(); // boot binds the click listener + departure observer
    // Simulate a browser click: capture listener (bridge) runs, then the
    // onclick property handler if one is assigned.
    const click = () => { if (btn.disabled) return; if (listeners.click) listeners.click(); if (typeof btn.onclick === "function") btn.onclick(); };
    // Departure drivers: in the app every one of these closes the view
    // through the shared dialog helpers, i.e. removes the open attribute.
    const leave = () => { safetyDlg.open = false; };
    const enter = () => { safetyDlg.open = true; };
    const escape = () => { safetyDlg.open = false; }; // Escape closes the view the same way
    return { ctx, btn, status, safetyDlg, click, listeners, leave, enter, escape };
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
        assert.match(world.status.textContent, /Loading/, "status line names the pending load");
        assert.equal(roomOpens, 0, "room not opened before pack lands");
        resolveLoader();
        await tick(); await tick();
        assert.equal(roomOpens, 1, "queued intent opens the room exactly once when the pack lands");
        assert.equal(world.btn.disabled, false, "button restored after flush");
        assert.equal(world.btn.textContent, "Open Scene Steward room");
        assert.equal(world.status.textContent, "", "status line cleared once the queued open completes");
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
        assert.equal(world.status.textContent, "", "status line cleared when the intent is dropped");
    }
    // 5. Chatterine-Work retest case: queue, leave, re-enter, then the
    // pack lands — the room must NOT open without a new click.
    {
        let resolveLoader;
        let roomOpens = 0;
        const world = makeWorld(() => new Promise(res => { resolveLoader = () => { world.btn.onclick = () => { roomOpens++; }; res(true); }; }));
        world.click(); world.click();
        world.leave();
        world.enter(); // another visit, no new Steward click
        resolveLoader();
        await tick(); await tick();
        assert.equal(roomOpens, 0, "old intent must not survive leaving and reentering");
        assert.equal(world.btn.disabled, false, "button restored after the stale intent is retired");
        assert.equal(world.status.textContent, "", "status line cleared when the stale intent is retired");
    }
    // 6. Leave via Escape, then re-enter: same — no room without a click.
    {
        let resolveLoader;
        let roomOpens = 0;
        const world = makeWorld(() => new Promise(res => { resolveLoader = () => { world.btn.onclick = () => { roomOpens++; }; res(true); }; }));
        world.click();
        world.escape();
        world.enter();
        resolveLoader();
        await tick(); await tick();
        assert.equal(roomOpens, 0, "Escape departure cancels the queued intent");
        assert.equal(world.btn.disabled, false, "button restored after Escape departure");
    }
    // 7. A stale failure must not paint over a later visit.
    {
        let rejectLoader;
        const world = makeWorld(() => new Promise((res, rej) => { rejectLoader = () => rej(new Error("boom")); }));
        world.click();
        world.leave();
        world.enter(); // another visit, no new Steward click
        rejectLoader();
        await tick(); await tick();
        assert.equal(world.btn.disabled, false, "button stays usable after a stale failure");
        assert.equal(world.btn.textContent, "Open Scene Steward room", "stale failure must not paint a retry label");
        assert.equal(world.status.textContent, "", "stale failure must not name itself in the status line");
    }
    // 8. A fresh click in the new visit still works after the old
    // intent was cancelled (no double fire, no stuck state).
    {
        let resolveLoader;
        let roomOpens = 0;
        const world = makeWorld(() => new Promise(res => { resolveLoader = () => { world.btn.onclick = () => { roomOpens++; }; res(true); }; }));
        world.click();
        world.leave();
        world.enter();
        world.click(); // fresh click in the new visit
        assert.equal(world.btn.disabled, true, "fresh click queues while the pack loads");
        resolveLoader();
        await tick(); await tick();
        assert.equal(roomOpens, 1, "fresh click opens the room exactly once");
        assert.equal(world.status.textContent, "", "status line cleared after the fresh open completes");
    }
    // 9. Chat-AI MCP sync contract (2026-12-16): the Connect panel
    // is host-only, guests keep QR-only setup, polling stops on
    // close/leave, and every phone shows its recording identity
    // plus its own receipt button. Behavioural create/poll/ack
    // coverage lives in sentinel-room.test.cjs; this pins the
    // wiring the bridge depends on.
    {
        const roomSrc = readFileSync("app/js/modules/10h-sentinel-room.js", "utf8");
        const room = require("../app/js/modules/10h-sentinel-room.js");
        assert.equal(room.MCP_ROOM_URL, "https://capades.io/mcp/room.php");
        assert.equal(room.MCP_POLL_MS, 2000);
        assert.match(roomSrc, /Connect chat AI \(MCP\)/);
        assert.ok(!roomSrc.includes("data-room-mcp-create"), "no separate Create binding button; copy auto-creates");
        // Visible language is Connect/Disconnect chat AI only
        // (Jason, 2026-12-18): "binding" is internal machinery.
        assert.match(roomSrc, />Disconnect chat AI<\/button>/);
        for (const phrase of ["Binding created", "Chat AI bound", "Binding code:",
                "Creating chat-AI binding", "bind this room", "plan binds",
                "bound as the agenda", "Seat binding", "[bound live]"]) {
            assert.ok(!roomSrc.includes(phrase), "no visible binding language: " + phrase);
        }
        assert.match(roomSrc, /createMcpBinding\(\{ quiet: true \}\)/);
        assert.match(roomSrc, /_mcpCreatePromise/, "concurrent copies share one binding creation");
        assert.match(roomSrc, /data-room-mcp-copy/);
        assert.match(roomSrc, /data-room-mcp-status/);
        // Connect chat AI is at the top of the host Sentinel room,
        // above the room code / QR header (Jason, 2026-12-18).
        assert.match(roomSrc, /facilitatorHtml \+ headerHtml \+ lobbyHtml/, "Connect panel inside Room controls drawer");
        assert.match(roomSrc, /data-room-controls-drawer/, "one Room controls drawer");
        // Panel builder itself refuses non-hosts, so a guest render
        // can never surface binding setup.
        assert.match(roomSrc, /function mcpPanelHtml\(s\) \{\s*\n\s*if \(!s \|\| s\.role !== "host"\) return "";/);
        // MCP events go through the existing focus path, outside
        // agenda still pending the host's Allow.
        assert.match(roomSrc, /focusTopic\(topicId, \{ source: "mcp-chat", mcpSeq: seq, skin: ev\.skin \|\| skin \}\)/);
        assert.match(roomSrc, /"pending-allow"/);
        // Acks carry aggregate state only.
        assert.match(roomSrc, /state_text: roomStateAggregateText\(\)/);
        // Polling stops when the room closes or the phone leaves.
        const closeBody = extractFunction(roomSrc, "closeRoom");
        const leaveBody = extractFunction(roomSrc, "leaveRoom");
        assert.match(closeBody, /stopMcpPolling\(\)/);
        assert.match(leaveBody, /stopMcpPolling\(\)/);
        // Every phone: recording identity line + own receipt button.
        assert.match(roomSrc, /data-room-identity/);
        assert.match(roomSrc, /Not recording/);
        assert.match(roomSrc, /data-room-own-receipt/);
        assert.match(roomSrc, /Copy my room receipt/);
        // Paste-a-reply another-tab section deleted 2026-12-17
        // (Sentinel cleanup ruling); receipts remain.
        assert.doesNotMatch(roomSrc, /Use an AI in another tab/); // deleted 2026-12-17 Sentinel cleanup
        assert.doesNotMatch(roomSrc, /data-room-external-ai/);
        assert.match(roomSrc, /highlight_reasons/);
        assert.match(roomSrc, /data-room-reasons/);
    }
    console.log("steward-room-bridge: all assertions passed");
})().catch(e => { console.error(e); process.exit(1); });
