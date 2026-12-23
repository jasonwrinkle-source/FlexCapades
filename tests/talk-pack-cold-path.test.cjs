// Talk-pack cold path (2026-12-22 surface packs): prompt-core +
// zero-profile + cartography + interview-me ship in the lazy
// data-talk.js pack. Core surfaces that exist before it lands —
// the On Deck and Setter paste fields, the Paste back and
// Interview Me doors — must not silently drop a paste or a click
// that beats the pack: intent loads the pack and the action
// replays exactly once (the paste handler auto-applies, so a
// per-keystroke replay would double-apply). Pack wiring itself
// is readyState-safe, so a late load still wires every door.
const { readFileSync, readdirSync } = require("node:fs");
const vm = require("node:vm");
const assert = require("node:assert/strict");
const test = require("node:test");

const read = (p) => readFileSync(p, "utf8");

class El {
    constructor(tag) {
        this.tagName = String(tag).toUpperCase();
        this.children = [];
        this.parentNode = null;
        this.attributes = {};
        this.className = "";
        this.dataset = {};
        this.id = "";
        this.value = "";
        this._text = "";
        this.listeners = {};
        this.hidden = false;
        this.open = false;
        const self = this;
        this.classList = {
            add(c) { if (!self.classList.contains(c)) self.className = (self.className + " " + c).trim(); },
            contains(c) { return self.className.split(/\s+/).includes(c); },
            toggle(c, force) {
                const has = self.classList.contains(c);
                if (force === undefined ? !has : force) self.classList.add(c);
                else self.className = self.className.split(/\s+/).filter((x) => x && x !== c).join(" ");
            }
        };
    }
    set textContent(v) { this._text = String(v); if (v === "") this.children = []; }
    get textContent() { return this._text + this.children.map((c) => c.textContent).join(""); }
    setAttribute(k, v) { this.attributes[k] = String(v); if (k === "id") this.id = String(v); }
    getAttribute(k) { return k in this.attributes ? this.attributes[k] : null; }
    get firstElementChild() { return this.children[0] || null; }
    appendChild(child) {
        if (child.tagName === "#FRAGMENT") {
            [...child.children].forEach((c) => this.appendChild(c));
            child.children = [];
            return child;
        }
        if (child.parentNode) child.remove();
        child.parentNode = this;
        this.children.push(child);
        return child;
    }
    append(...kids) { kids.forEach((k) => this.appendChild(k)); }
    insertBefore(child, ref) {
        if (!ref) return this.appendChild(child);
        if (child.parentNode) child.remove();
        const i = this.children.indexOf(ref);
        child.parentNode = this;
        this.children.splice(i < 0 ? this.children.length : i, 0, child);
        return child;
    }
    remove() {
        if (this.parentNode) {
            const i = this.parentNode.children.indexOf(this);
            if (i >= 0) this.parentNode.children.splice(i, 1);
            this.parentNode = null;
        }
    }
    replaceChildren() { this.children = []; }
    addEventListener(type, fn) { (this.listeners[type] || (this.listeners[type] = [])).push(fn); }
    dispatch(type, ev) {
        const event = Object.assign({ target: this, isTrusted: true }, ev || {});
        (this.listeners[type] || []).slice().forEach((fn) => fn(event));
        return event;
    }
    matches(sel) {
        if (sel.startsWith("#")) return this.id === sel.slice(1);
        if (sel.startsWith(".")) return this.classList.contains(sel.slice(1));
        const m = sel.match(/^\[data-view-target="([^"]+)"\]$/);
        if (m) return this.getAttribute("data-view-target") === m[1];
        return this.tagName === sel.toUpperCase();
    }
    querySelector(sel) {
        const parts = sel.trim().split(/\s+/);
        let scope = [this];
        for (const part of parts) {
            const next = [];
            const walk = (el) => {
                for (const c of el.children) {
                    if (c.matches(part)) next.push(c);
                    walk(c);
                }
            };
            scope.forEach(walk);
            scope = next;
            if (!scope.length) return null;
        }
        return scope[0] || null;
    }
    querySelectorAll(sel) {
        const out = [];
        const walk = (el) => {
            for (const c of el.children) {
                if (c.matches(sel)) out.push(c);
                walk(c);
            }
        };
        walk(this);
        return out;
    }
    closest(sel) {
        let el = this;
        while (el) {
            if (sel.startsWith("details.") && el.tagName === "DETAILS" &&
                el.classList.contains(sel.slice("details.".length))) return el;
            el = el.parentNode;
        }
        return null;
    }
    focus() { this.focused = true; }
}

function findById(root, id) {
    if (!root) return null;
    if (root.id === id) return root;
    for (const c of root.children) {
        const hit = findById(c, id);
        if (hit) return hit;
    }
    return null;
}

function extractFunction(src, name) {
    const marker = `function ${name}(`;
    let s = src.indexOf(marker);
    assert.ok(s >= 0, name);
    let i = src.indexOf("{", s), d = 0, str = null, esc = false;
    for (; i < src.length; i++) {
        const c = src[i];
        if (str) {
            if (esc) esc = false;
            else if (c === "\\") esc = true;
            else if (c === str) str = null;
            continue;
        }
        if (c === '"' || c === "'" || c === "`") { str = c; continue; }
        if (c === "/" && src[i + 1] === "/") { i = src.indexOf("\n", i); continue; }
        if (c === "{") d++;
        else if (c === "}") { d--; if (!d) return src.slice(s, i + 1); }
    }
    throw new Error(name);
}

const tick = () => new Promise((resolve) => setImmediate(resolve));

// ---- Doors: core catch-up in 06d5-talk-ui ----

function runTalkUi(sx) {
    const body = new El("body");
    const menu = new El("div");
    menu.id = "viewNavMenu";
    const item = (target, id) => {
        const b = new El("button");
        b.className = "view-nav-item";
        if (target) b.setAttribute("data-view-target", target);
        if (id) b.id = id;
        const span = new El("span");
        span.className = "view-nav-text";
        const strong = new El("strong");
        const small = new El("small");
        span.append(strong, small);
        b.appendChild(span);
        menu.appendChild(b);
        return b;
    };
    item("scout"); item("safety"); item("setter"); item("scribe");
    item("map"); item("list");
    const pasteback = item(null, "sxUniversalPastebackItem");
    const interview = new El("button");
    interview.id = "interviewMeButton";
    body.append(menu, interview);
    const document = {
        readyState: "complete",
        body,
        activeElement: null,
        getElementById(id) { return findById(body, id); },
        createElement(tag) { return new El(tag); },
        createDocumentFragment() { return new El("#fragment"); },
        querySelectorAll(sel) { return body.querySelectorAll(sel); },
        addEventListener() {}
    };
    const window = {
        location: { search: "", href: "https://quest.capades.io/hosted/app.html#app/list" },
        SX: sx
    };
    const ctx = vm.createContext({
        window, document, URL, URLSearchParams, console,
        setTimeout() { return 0; },
        setInterval() { return { unref() {} }; },
        clearInterval() {}
    });
    vm.runInContext(read("app/js/modules/06d5-talk-ui.js"), ctx);
    return { menu, pasteback, interview, window };
}

test("door click that beats the talk pack replays exactly once", async () => {
    let resolveLoad;
    let loads = 0;
    const opens = [];
    const sx = {
        sxErrLog() {},
        sxLoadTalk() {
            loads++;
            return new Promise((resolve) => { resolveLoad = resolve; });
        }
    };
    const { menu, pasteback, interview } = runTalkUi(sx);
    menu.hidden = false;
    pasteback.dispatch("click");
    pasteback.dispatch("click"); // repeat click during load coalesces
    assert.equal(loads, 1);
    assert.equal(opens.length, 0);
    // The pack lands: it registers its opener and wires the button
    // (dataset flag), as 05b3a does.
    sx.sxOpenUniversalPasteback = () => { opens.push("pasteback"); };
    pasteback.dataset.sxPastebackWired = "1";
    resolveLoad(true);
    await tick();
    assert.deepEqual(opens, ["pasteback"], "the dropped click replays once");
    assert.equal(menu.hidden, true, "menu closes as the pack handler would");
    // Later clicks are the pack listener's; core stands down.
    pasteback.dispatch("click");
    await tick();
    assert.deepEqual(opens, ["pasteback"]);
    assert.equal(loads, 1);

    // Interview Me: the original trusted event reaches the opener.
    let seenEv = null;
    sx.sxLoadTalk = () => {
        loads++;
        return Promise.resolve().then(() => {
            sx.sxInterviewMeOpen = (ev) => { seenEv = ev; opens.push("interview"); };
            interview.dataset.sxInterviewMeWired = "1";
        });
    };
    const ev = interview.dispatch("click");
    await tick();
    assert.deepEqual(opens, ["pasteback", "interview"]);
    assert.equal(seenEv, ev, "original click event preserved for the trusted gate");
});

test("door load failure opens nothing and the next click retries", async () => {
    let loads = 0;
    const sx = {
        sxErrLog() {},
        sxLoadTalk() { loads++; return Promise.reject(new Error("offline")); }
    };
    const { pasteback } = runTalkUi(sx);
    pasteback.dispatch("click");
    await tick();
    assert.equal(loads, 1);
    pasteback.dispatch("click");
    await tick();
    assert.equal(loads, 2, "failure does not wedge the door");
});

// ---- Setter paste field: 06d1b ----

function runSetterPaste(sx) {
    const paste = new El("textarea");
    paste.id = "setterResponsePaste";
    const container = new El("div");
    const status = new El("p");
    const details = new El("details");
    const byId = {
        setterResponsePaste: paste,
        setterRatingSuggestions: container,
        setterRatingStatus: status,
        setterResponsePasteDetails: details
    };
    const src = read("app/js/modules/06d1b-export-pasteback-viewer-crop.js");
    const start = src.indexOf("(() => {");
    const end = src.indexOf("})(),", start);
    assert.ok(start >= 0 && end > start, "setter paste IIFE found");
    const ctx = vm.createContext({
        window: { SX: sx },
        e: { byId: (id) => byId[id] || null },
        console
    });
    vm.runInContext(src.slice(start, end + "})()".length), ctx);
    return { paste, container, status, details };
}

test("setter paste before the talk pack loads applies once with the latest value", async () => {
    let resolveLoad;
    const applied = [];
    const sx = {
        sxErrLog() {},
        sxLoadTalk() { return new Promise((resolve) => { resolveLoad = resolve; }); }
    };
    const { paste } = runSetterPaste(sx);
    paste.dispatch("focus"); // preload intent, empty field
    paste.value = "receipt v1";
    paste.dispatch("input");
    paste.value = "receipt v2";
    paste.dispatch("input");
    paste.dispatch("input");
    assert.equal(applied.length, 0);
    sx.sxZeroProfileActive = () => true;
    sx.sxMapTalkContext = { topicIds: ["t1"] };
    sx.sxHandleRatingPaste = (value, topicIds) => { applied.push([value, topicIds]); };
    resolveLoad(true);
    await tick();
    assert.deepEqual(applied, [["receipt v2", ["t1"]]],
        "coalesced to one apply of the current value");
    paste.value = "receipt v3";
    paste.dispatch("input");
    assert.deepEqual(applied, [["receipt v2", ["t1"]], ["receipt v3", ["t1"]]],
        "loaded behavior unchanged: input applies immediately");
});

test("setter paste catch-up still respects the zero-profile gate", async () => {
    const applied = [];
    const sx = {
        sxErrLog() {},
        sxLoadTalk() {
            return Promise.resolve().then(() => {
                sx.sxZeroProfileActive = () => false;
                sx.sxHandleRatingPaste = (v) => { applied.push(v); };
            });
        }
    };
    const { paste, container, status } = runSetterPaste(sx);
    container.appendChild(new El("button"));
    paste.value = "personal setter text";
    paste.dispatch("input");
    await tick();
    assert.deepEqual(applied, [], "personal Setter paste never whole-map applies");
    assert.equal(container.children.length, 0);
    assert.equal(status.textContent, "");
});

// ---- On Deck paste panel: 03d4 ----

function runOnDeckPanel(sx) {
    const src = read("app/js/modules/03d4-outline-ondeck.js");
    const declAt = src.indexOf("let __sxOnDeckPasteText");
    const panelFn = extractFunction(src, "__sxOnDeckPastebackPanel");
    const body = new El("body");
    const document = {
        activeElement: null,
        createElement(tag) { return new El(tag); },
        getElementById(id) { return findById(body, id); }
    };
    const ctx = vm.createContext({ window: { SX: sx }, document, console });
    vm.runInContext(
        src.slice(declAt, src.indexOf("function __sxOnDeckPastebackPanel")) +
        panelFn + "\nthis.__panel = __sxOnDeckPastebackPanel();",
        ctx);
    const panel = ctx.__panel;
    body.appendChild(panel);
    return {
        panel,
        text: findById(body, "sxOnDeckPastebackText"),
        status: findById(body, "sxOnDeckPastebackStatus"),
        clip: findById(body, "sxOnDeckPastebackClipboard")
    };
}

test("on deck paste before the talk pack loads applies once; clipboard click likewise", async () => {
    const resolvers = [];
    let loads = 0;
    const applied = [];
    const clipboardReads = [];
    const sx = {
        sxErrLog() {},
        sxLoadTalk() {
            loads++;
            return new Promise((resolve) => { resolvers.push(resolve); });
        }
    };
    const { text, clip } = runOnDeckPanel(sx);
    text.dispatch("paste");
    text.value = "receipt v1";
    text.dispatch("input");
    text.value = "receipt v2";
    text.dispatch("input");
    clip.dispatch("click");
    clip.dispatch("click"); // coalesces with the in-flight clipboard load
    assert.equal(loads, 2, "field load and clipboard load each start once");
    sx.sxHandleRatingPaste = (value) => { applied.push(value); };
    sx.sxClipboardPasteReceipt = () => { clipboardReads.push(1); };
    resolvers.forEach((resolve) => resolve(true));
    await tick();
    assert.deepEqual(applied, ["receipt v2"], "one apply, latest value");
    assert.equal(clipboardReads.length, 1, "one clipboard read");
    text.value = "receipt v3";
    text.dispatch("input");
    assert.deepEqual(applied, ["receipt v2", "receipt v3"],
        "loaded behavior unchanged");
});

test("on deck paste load failure keeps the text and says so", async () => {
    const sx = {
        sxErrLog() {},
        sxLoadTalk() { return Promise.reject(new Error("offline")); }
    };
    const { text, status } = runOnDeckPanel(sx);
    text.value = "receipt";
    text.dispatch("input");
    await tick();
    assert.equal(text.value, "receipt");
    assert.match(status.textContent, /kept here/);
});

// ---- Disclosure wrap late-load safety: 05b3a ----

test("copy/paste wrap never hides a field in use when the pack lands late", () => {
    const src = read("app/js/modules/05b3a-zero-profile-selection.js");
    const idsAt = src.indexOf("var __sxCopyPasteFieldIds");
    const wrapFn = extractFunction(src, "sxWrapCopyPasteFields");
    const body = new El("body");
    const inUse = new El("textarea");
    inUse.id = "setterResponsePaste";
    inUse.value = "half-pasted receipt";
    inUse.selectionStart = 4;
    inUse.selectionEnd = 9;
    let restoredSelection = null;
    inUse.setSelectionRange = (a, b) => { restoredSelection = [a, b]; };
    const idle = new El("textarea");
    idle.id = "converterInput";
    body.append(inUse, idle);
    const document = {
        activeElement: inUse,
        createElement(tag) { return new El(tag); },
        getElementById(id) { return findById(body, id); }
    };
    const ctx = vm.createContext({ document, console });
    vm.runInContext(src.slice(idsAt, src.indexOf("function sxWrapCopyPasteFields")) +
        wrapFn + "\nsxWrapCopyPasteFields();", ctx);
    const inUseWrap = inUse.parentNode;
    assert.equal(inUseWrap.tagName, "DETAILS");
    assert.equal(inUseWrap.open, true, "field holding text stays visible");
    assert.equal(inUse.focused, true, "focus restored after the move");
    assert.deepEqual(restoredSelection, [4, 9]);
    assert.equal(idle.parentNode.open, false, "idle empty field still collapses");
});

// ---- Source-level contract pins ----

test("pack wiring is readyState-safe in all three wire sites", () => {
    for (const [file, fn] of [
        ["app/js/modules/05b3a-zero-profile-selection.js", "sxInstallUniversalPastebackDoor"],
        ["app/js/modules/05b4b-cartography-answer-lookback.js", "sxCartographyWire"],
        ["app/js/modules/05b5-interview-me.js", "sxInterviewMeWire"]
    ]) {
        const src = read(file);
        assert.ok(src.includes(
            `if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", ${fn});`),
            file + " defers only while loading");
        assert.ok(src.includes(`else ${fn}();`),
            file + " wires immediately when loaded late");
    }
});

test("pending state is session-only, created by the pack itself", () => {
    const pending = read("app/js/modules/05b3c-zero-profile-pending-write.js");
    assert.ok(pending.includes("var __sxMapTalkPending = {};"));
    assert.ok(!/localStorage|sessionStorage|Storage\.local|indexedDB/.test(pending),
        "no persisted pending state to restore before the pack loads");
    const movement = pending.slice(pending.indexOf("var __sxMovementLog"));
    assert.ok(movement.startsWith("var __sxMovementLog = {};"),
        "movement log is session state too");
});

test("door selectors are exact; the hot-list pasteback button does not exist", () => {
    const tail = read("app/html/09-tail.html");
    assert.ok(tail.includes('id="sxUniversalPastebackItem"'));
    const hot = read("app/html/02-hot-list.html");
    assert.ok(hot.includes('id="interviewMeButton"'));
    // sxHotListPastebackBtn is wired defensively in 05b3a but no
    // shell element carries it; an intent selector for it would
    // be dead. Pin that so the loader list stays honest.
    for (const f of readdirSync("app/html")) {
        assert.ok(!read("app/html/" + f).includes("sxHotListPastebackBtn"), f);
    }
});
