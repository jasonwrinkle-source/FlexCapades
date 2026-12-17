// Talk/Room/Map/People A/B regroup (?ui=talk), 2026-12-16.
// Classic is the default and must stay classic; Talk mode regroups
// the same menu items under four groups with a one-click rollback.
const { readFileSync } = require("node:fs");
const vm = require("node:vm");
const assert = require("node:assert/strict");

const SRC = readFileSync("app/js/modules/06d5-talk-ui.js", "utf8");
const CSS = readFileSync("app/css/components/09-talk-ui.css", "utf8");
const BUNDLE = readFileSync("app/data/build-bundle.py", "utf8");
const TAIL = readFileSync("app/html/09-tail.html", "utf8");

class El {
    constructor(tag) {
        this.tagName = tag.toUpperCase();
        this.children = [];
        this.parentNode = null;
        this.attributes = {};
        this.className = "";
        this._text = "";
        this.id = "";
        this.href = "";
        const self = this;
        this.classList = {
            add(c) { if (!self.classList.contains(c)) self.className = (self.className + " " + c).trim(); },
            contains(c) { return self.className.split(/\s+/).includes(c); }
        };
    }
    set textContent(v) { this._text = String(v); if (v === "") this.children = []; }
    get textContent() {
        return this._text + this.children.map((c) => c.textContent).join("");
    }
    setAttribute(k, v) { this.attributes[k] = String(v); if (k === "id") this.id = String(v); }
    getAttribute(k) { return k in this.attributes ? this.attributes[k] : null; }
    get firstChild() { return this.children[0] || null; }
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
}

function menuItem(target, strong, small, id) {
    const b = new El("button");
    b.className = "view-nav-item";
    if (target) b.setAttribute("data-view-target", target);
    if (id) b.id = id;
    const span = new El("span"); span.className = "view-nav-text";
    const st = new El("strong"); st.textContent = strong;
    const sm = new El("small"); sm.textContent = small;
    span.appendChild(st); span.appendChild(sm);
    b.appendChild(span);
    return b;
}
function classicMenu() {
    const menu = new El("div");
    menu.id = "viewNavMenu";
    const g1 = new El("div"); g1.className = "view-nav-group"; g1.textContent = "Map & Rate";
    const g2 = new El("div"); g2.className = "view-nav-group"; g2.textContent = "Compare & Plan";
    menu.appendChild(g1);
    menu.appendChild(menuItem("list", "Hot List", "Rate topic by topic"));
    menu.appendChild(menuItem(null, "Paste back", "Paste a receipt", "sxUniversalPastebackItem"));
    menu.appendChild(menuItem("map", "Hypermap", "The visual map"));
    menu.appendChild(g2);
    menu.appendChild(menuItem("scout", "Scene Scout", "Cast a group"));
    menu.appendChild(menuItem("setter", "Scene Setter", "Agreements"));
    menu.appendChild(menuItem("scribe", "Scene Scribe", "Stories"));
    menu.appendChild(menuItem("safety", "Scene Sentinel", "Plan, room, signals"));
    return menu;
}

function run(search) {
    const menu = classicMenu();
    const body = new El("body");
    const viewBtn = new El("button");
    viewBtn.className = "view-nav-btn";
    viewBtn.textContent = "Hypermap ▾";
    body.appendChild(viewBtn);
    const document = {
        readyState: "complete",
        body,
        getElementById(id) { return id === "viewNavMenu" ? menu : null; },
        createElement(tag) { return new El(tag); },
        createDocumentFragment() { return new El("#fragment"); },
        querySelectorAll(sel) { return body.querySelectorAll(sel); },
        addEventListener() {}
    };
    const observers = [];
    class MutationObserver {
        constructor(cb) { this.cb = cb; observers.push(this); }
        observe(target, options) { this.target = target; this.options = options; }
    }
    const window = {
        location: {
            search,
            href: "https://quest.capades.io/hosted/app.html" + search + "#app/map"
        },
        MutationObserver,
        SX: {
            sxSyncViewButton() { viewBtn.textContent = "Scene Sentinel ▾"; }
        }
    };
    const ctx = vm.createContext({
        window, document, URL, URLSearchParams,
        setTimeout(fn) { fn(); return 0; },
        setInterval() { return { unref() {} }; },
        clearInterval, console
    });
    vm.runInContext(SRC, ctx);
    return { menu, body, viewBtn, window, observers };
}

// --- classic default: no param and ?ui=classic keep shipped order ---
for (const search of ["?skin=questcapades", "?ui=classic&skin=questcapades"]) {
    const { menu, body, window, observers } = run(search);
    assert.equal(window.SX.sxTalkUi.talkMode, false);
    assert.equal(body.classList.contains("sx-talk-mode"), false);
    const targets = menu.children.map((c) => c.getAttribute("data-view-target")).filter(Boolean);
    assert.deepEqual(targets, ["list", "map", "scout", "setter", "scribe", "safety"],
        "classic menu order untouched");
    const link = menu.querySelector(".sx-ui-switch-item");
    assert.ok(link, "classic offers Try Talk layout");
    assert.equal(menu.children[0], link, "classic A/B switch is first, not clipped at menu foot");
    assert.match(link.textContent, /Try Talk layout/);
    assert.match(link.href, /ui=talk/);
    assert.match(link.href, /skin=questcapades/, "switch preserves skin param");
    assert.match(link.href, /#app\/map$/, "switch preserves hash");
    // Regression: a later classic-menu refresh removes the switch;
    // the observer must restore it instead of silently losing Talk.
    link.remove();
    assert.equal(menu.querySelector(".sx-ui-switch-item"), null);
    observers.filter((o) => o.target === menu).forEach((o) => o.cb());
    assert.match(menu.querySelector(".sx-ui-switch-item").textContent,
        /Try Talk layout/, "classic switch restored after menu rebuild");
}

// --- talk mode: regrouped, same routes, rollback present ---
{
    const { menu, body, viewBtn, window } = run("?ui=talk&skin=questcapades");
    assert.equal(window.SX.sxTalkUi.talkMode, true);
    assert.equal(body.classList.contains("sx-talk-mode"), true);
    const shape = menu.children.map((c) => {
        if (c.classList.contains("sx-talk-group")) return "GROUP:" + c._text;
        return c.getAttribute("data-view-target") || c.id ||
            (c.classList.contains("sx-ui-switch-item") ? "sx-ui-switch-item" : c.className);
    });
    assert.deepEqual(shape, [
        "sx-ui-switch-item",
        "GROUP:Talk", "setter", "scribe", "sxUniversalPastebackItem",
        "GROUP:Room", "safety",
        "GROUP:Map", "map", "list",
        "GROUP:People", "scout"
    ]);
    // every classic route still present exactly once
    const targets = menu.children.map((c) => c.getAttribute("data-view-target")).filter(Boolean).sort();
    assert.deepEqual(targets, ["list", "map", "safety", "scout", "scribe", "setter"]);
    // descriptors updated, strong classic names kept
    const list = menu.querySelector('[data-view-target="list"]');
    assert.match(list.textContent, /Hot List/);
    assert.match(list.textContent, /Review \/ edit ratings/);
    const link = menu.querySelector(".sx-ui-switch-item");
    assert.match(link.textContent, /Back to classic/);
    assert.match(link.href, /ui=classic/);
    assert.match(link.href, /skin=questcapades/);
    // view button names the group (Sentinel -> Room)
    assert.equal(viewBtn.textContent, "Room ▾");
    assert.equal(window.SX.sxTalkUi.buttonLabel("Hypermap"), "Map");
    assert.equal(window.SX.sxTalkUi.buttonLabel("Scene Scribe"), "Talk · Prepare");
    assert.equal(window.SX.sxTalkUi.buttonLabel("Unknown"), "Unknown");
}

// --- wiring pins ---
assert.match(BUNDLE, /"06d5-talk-ui\.js"/, "module in bundle parts");
assert.match(CSS, /body\.sx-talk-mode/, "talk CSS scoped to talk mode");
assert.ok(!/^body\s*\{/m.test(CSS), "no unscoped body rules");
for (const target of ["list", "map", "scout", "setter", "scribe", "safety"]) {
    assert.match(TAIL, new RegExp(`data-view-target="${target}"`),
        "classic menu still ships " + target);
}


// --- Setter -> Scribe -> Room pipeline, both layouts ---
const VIEWS = readFileSync("app/html/03-views.html", "utf8");
for (const current of ["setter", "scribe", "room"]) {
    assert.match(VIEWS, new RegExp(`data-pipeline-current="${current}"`),
        "pipeline bar for " + current);
}
assert.equal((VIEWS.match(/data-pipeline-status/g) || []).length, 3,
    "prompt-carry status on all three bars");
assert.match(VIEWS, /Continue to Scene Scribe/);
assert.match(VIEWS, /Skip to Room/);
assert.match(VIEWS, /Continue to Room/);
assert.match(VIEWS, /Back to Scene Scribe/);
assert.match(VIEWS, /Open Setter\/Scribe plan as room agenda/);
assert.match(VIEWS, /You do not submit this prompt to an AI here/);
// Pipeline carry regression (2026-12-17): Sex Setter + map-talk
// outline store encounter plans; zero-cast Scribe built prompt
// returns context; carry status reads Setter dataset material.
{
    const SETTER = readFileSync("app/js/modules/05d-scene-setter.js", "utf8");
    const SCRIBE = readFileSync("app/js/modules/05b-scribe.js", "utf8");
    assert.ok((SETTER.match(/dataset\.encounterPlan = JSON\.stringify/g) || []).length >= 3,
        "moderation, Sex, and map-talk Setter all store encounter plans");
    assert.match(SCRIBE, /zero cast used to[\s\S]*?return null|Pipeline carry \(2026-12-17 bug\): zero cast/);
    assert.match(SCRIBE, /zeroDoorwayIds = ladderIds\.filter/);
    assert.match(SRC, /negotiationPanel"\)\.dataset/);
}
// Regression: pipeline bar must get its own grid row in Setter/Scribe
// views (head + bar + scrolling body), with an opaque background —
// otherwise it overflows as a transparent non-scrolling overlay.
assert.match(CSS, /#negotiationDialog\.sx-app-view\[open\]:not\(\[hidden\]\):has\(> \.sx-pipeline-nav\),\s*#scribeChoiceDialog\.sx-app-view\[open\]:not\(\[hidden\]\):has\(> \.sx-pipeline-nav\) \{\s*grid-template-rows: auto auto minmax\(0, 1fr\) !important;/,
    "pipeline views get head/bar/body grid rows");
assert.match(CSS, /\.sx-pipeline-nav \{[^}]*background: var\(--paper-2\);/,
    "pipeline bar background is opaque");
{
    const { window } = run("?ui=talk");
    const ui = window.SX.sxTalkUi;
    assert.equal(ui.pipelineNext("setter"), "scribe");
    assert.equal(ui.pipelineNext("scribe"), "safety");
    assert.equal(ui.pipelineNext("safety"), null);
    const carried = ui.promptCarryText({
        setterTopics: 12, setterGuide: true,
        scribeForm: "discussion", scribeTopics: 8,
        roomAgenda: true
    });
    assert.match(carried, /Setter ✓ 12 topics \+ guide/);
    assert.match(carried, /Scribe ✓ discussion, 8 topics/);
    assert.match(carried, /Room ✓ agenda ready/);
    assert.match(carried, /No AI submission between steps/);
    const empty = ui.promptCarryText({});
    assert.match(empty, /Setter — nothing carried yet/);
    assert.match(empty, /Scribe — not added yet/);
    assert.match(empty, /Room — not opened yet/);
    // length presets regroup exact controls; custom preserved
    assert.deepEqual({ ...ui.lengthPresets.standard },
        { amount: "5", unit: "paragraphs", detail: "balanced" });
    assert.equal(ui.lengthPresetFor("", "paragraphs", "balanced"), "standard");
    assert.equal(ui.lengthPresetFor("7", "pages", "concise"), "custom");
    assert.equal(ui.phasePresets.none.main[0], false);
}

// --- general rule: primary action beside closed disclosure ---
function outsideDetails(html, detailsId, buttonId) {
    const d = html.indexOf(`id="${detailsId}"`);
    const close = html.indexOf("</details>", d);
    const btn = html.indexOf(`id="${buttonId}"`);
    assert.ok(d >= 0 && close > d && btn > close,
        buttonId + " surfaced outside " + detailsId);
}
assert.ok(!VIEWS.includes('id="setterManualPath"'),
    "no prompt-download triangle: it hid one button, less than it took");
assert.match(VIEWS, /id="copyNegotiation"/, "copy prompt surfaced");
assert.match(VIEWS, /id="downloadPlayGuide"/, "download prompt surfaced");
assert.match(CSS, /\.sx-pipeline-actions \.action-btn \{[^}]*min-height: 30px;/,
    "compact pipeline action buttons");
outsideDetails(VIEWS, "scribeManualPath", "copyScenePrompt");
outsideDetails(VIEWS, "negotiationGuideDetails", "copyNegotiationGuide");
assert.match(VIEWS, /sx-disclosure-primary-row/);
assert.match(VIEWS, /sx-primary-surfaced/);
assert.match(CSS, /\.sx-disclosure-primary-row/);
assert.match(VIEWS, /id="scribeLengthPreset"/, "one length preset up front");
assert.match(VIEWS, /id="scribePageCount"/, "exact length controls preserved");
assert.match(VIEWS, /id="scribePhasePreset"/);
assert.match(VIEWS, /id="setterPhasePreset"/);
assert.ok(!/<details[^>]*id="setterDetailsWrap"/.test(VIEWS),
    "no nested scene-details triangle");
assert.ok(!/<details[^>]*id="scribeBriefDetails"/.test(VIEWS),
    "no nested brief triangle");
assert.match(VIEWS, /Build &amp; copy prompt/);

console.log("talk-ui: all assertions passed");
