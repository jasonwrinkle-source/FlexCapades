// Full-name view selector — THE layout (classic retired
// 2026-12-18; People/Talk/Room/Map renaming removed 2026-12-19).
// Every entry lands in Talk; no layout toggle.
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

// --- Talk only (Jason, 2026-12-18): classic retired, every entry
// lands in Talk, no layout toggle, Scene Stager first ---
for (const search of ["?skin=questcapades", "?ui=classic&skin=questcapades", "?ui=talk&skin=questcapades"]) {
    const { menu, body, viewBtn, window } = run(search);
    assert.equal(window.SX.sxTalkUi.talkMode, true, search + " lands in Talk");
    assert.equal(body.classList.contains("sx-talk-mode"), true);
    assert.equal(menu.querySelector(".sx-ui-switch-item"), null, "no layout toggle");
    const shape = menu.children.map((c) => {
        if (c.classList.contains("sx-talk-group")) return "GROUP:" + c._text;
        return c.getAttribute("data-view-target") || c.id || c.className;
    });
    assert.deepEqual(shape, [
        "scout", "setter", "scribe", "safety", "map", "list", "sxUniversalPastebackItem"
    ], search + " menu order, Scene Stager first, no group headers");
    const targets = menu.children.map((c) => c.getAttribute("data-view-target")).filter(Boolean).sort();
    assert.deepEqual(targets, ["list", "map", "safety", "scout", "scribe", "setter"],
        "every route still present exactly once, no capability loss");
    const list = menu.querySelector('[data-view-target="list"]');
    assert.match(list.textContent, /Hot List/);
    assert.match(list.textContent, /Review \/ edit ratings/);
    assert.equal(viewBtn.textContent, "Scene Sentinel \u25be");
    assert.equal(window.SX.sxTalkUi.buttonLabel("Hypermap"), "Hypermap");
    assert.equal(window.SX.sxTalkUi.buttonLabel("Scene Stager"), "Scene Stager");
    assert.equal(window.SX.sxTalkUi.buttonLabel("Scene Setter"), "Scene Setter");
    assert.equal(window.SX.sxTalkUi.buttonLabel("Scene Scribe"), "Scene Scribe");
    assert.equal(window.SX.sxTalkUi.buttonLabel("Scene Sentinel"), "Scene Sentinel");
    assert.equal(window.SX.sxTalkUi.buttonLabel("Hot List"), "Hot List");
    assert.equal(window.SX.sxTalkUi.buttonLabel("Unknown"), "Unknown");
}

// --- wiring pins ---
assert.match(BUNDLE, /"06d5-talk-ui\.js"/, "module in bundle parts");
assert.match(CSS, /body\.sx-talk-mode/, "talk CSS scoped to talk mode");
assert.ok(!/^body\s*\{/m.test(CSS), "no unscoped body rules");
for (const target of ["list", "map", "scout", "setter", "scribe", "safety"]) {
    assert.match(TAIL, new RegExp(`data-view-target="${target}"`),
        "menu still ships " + target);
}


// --- Setter -> Scribe -> Scene Sentinel pipeline ---
const VIEWS = readFileSync("app/html/03-views.html", "utf8");
for (const current of ["scout", "setter", "scribe", "room"]) {
    assert.match(VIEWS, new RegExp(`data-pipeline-current="${current}"`),
        "pipeline bar for " + current);
}
assert.equal((VIEWS.match(/data-pipeline-status/g) || []).length, 4,
    "prompt-carry status on all four bars (Stager included)");
assert.doesNotMatch(VIEWS, /Continue to Scene|Skip to Room|Continue to Room|Back to Scene/,
    "flow bar is the only pipeline navigation; no duplicate continue/skip buttons");
assert.ok(!VIEWS.includes("Open Setter/Scribe plan as room agenda"), "agenda auto-loads, no button");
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
assert.match(CSS, /#sceneScoutDialog\.sx-app-view\[open\]:not\(\[hidden\]\):has\(> \.sx-pipeline-nav\)[\s\S]*?grid-template-rows: auto auto minmax\(0, 1fr\) !important;/,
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
    assert.match(carried, /Scene Sentinel ✓ agenda ready/);
    assert.match(carried, /No AI submission between steps/);
    const empty = ui.promptCarryText({});
    assert.match(empty, /Setter — nothing carried yet/);
    assert.match(empty, /Scribe — not added yet/);
    assert.match(empty, /Scene Sentinel — not opened yet/);
    // compact length preset removed; phase presets remain
    assert.equal(ui.lengthPresets, undefined);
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
// Copy Session zero / negotiation guide inline in its actions row,
// not floating beside the disclosure (2026-12-18).
{
    const d = VIEWS.indexOf('id="negotiationGuideDetails"');
    const btn = VIEWS.indexOf('id="copyNegotiationGuide"');
    const actions = VIEWS.indexOf('class="setter-output-actions"', d);
    assert.ok(d >= 0 && btn > actions && actions > d, "copy button inline in actions");
    assert.ok(!VIEWS.includes("sx-primary-surfaced"), "no floating surfaced copy button");
}
assert.match(CSS, /\.sx-disclosure-primary-row/);
assert.ok(!VIEWS.includes('id="scribeLengthPreset"'),
    "compact length preset duplicate removed");
assert.strictEqual((VIEWS.match(/id="scribePageCount"/g) || []).length, 1,
    "exactly one nuanced target-length control");
assert.ok(!VIEWS.includes('id="scribePageCountHelp"'),
    "no length explanatory body text; explanation is the legend hover tip");
assert.match(VIEWS, /id="scribeLengthLegend" title="Target length:/,
    "length explanation lives in the legend hover tip");
const storyOpts = VIEWS.indexOf('id="scribeStoryOptions"');
const advanced = VIEWS.indexOf('id="scribeAdvancedDetails"');
assert.ok(storyOpts >= 0 && storyOpts < advanced, "story sub-options sit with the form, not in Advanced");
for (const id of ["scribePresentationField", "scribeDeliveryWrap", "scribePageCount"]) {
    const at = VIEWS.indexOf('id="' + id + '"');
    assert.ok(at > storyOpts && at < advanced, id + " is a Story sub-option");
}
assert.match(VIEWS, /Advanced options — details, phases, explicitness/,
    "Advanced no longer lists presentation or length");
assert.match(VIEWS, /id="scribePhasePreset"/);
assert.match(VIEWS, /id="setterPhasePreset"/);
assert.ok(!/<details[^>]*id="setterDetailsWrap"/.test(VIEWS),
    "no nested scene-details triangle");
assert.ok(!/<details[^>]*id="scribeBriefDetails"/.test(VIEWS),
    "no nested brief triangle");
assert.match(VIEWS, /Build &amp; copy prompt/);
assert.ok(!VIEWS.includes('id="scribePlayBtn"'), "Play duplicate removed");
assert.ok(!VIEWS.includes('id="scribeOpenStewardRoom"'), "outdated Open room button removed");
assert.ok(!/scribe-compact-row" style="position: sticky/.test(VIEWS),
    "Scribe primary actions inline, not floating");
assert.match(VIEWS, /id="scribeAiDetails"/, "Direct AI generation under disclosure");
assert.ok(VIEWS.indexOf('id="gwSetupDisclosure"') < VIEWS.indexOf('id="gwListenToggle"'),
    "GibberWear listener under GibberWear setup");
assert.ok(VIEWS.indexOf('id="gwListenToggle"') < VIEWS.indexOf('id="gwOutputDisclosure"'),
    "GibberWear monitor after listener");
assert.match(VIEWS, />GibberWear monitor<\/summary>/);
assert.ok(VIEWS.indexOf('id="gwOutputDisclosure"') < VIEWS.indexOf('id="gwMetricE"'),
    "enjoyment/heat/endurance inside GibberWear monitor");
assert.match(CSS, /\.safety-sections > \.sx-pipeline-nav \{[^}]*grid-column: 1 \/ -1;/,
    "Sentinel flow bar full width");
assert.match(CSS, /grid-template-columns: minmax\(290px, 360px\) minmax\(0, 1fr\)/,
    "Sentinel left pane squished narrow");
assert.ok(VIEWS.indexOf('id="scribeAiDetails"') < VIEWS.indexOf('id="scribeAiPanel"'),
    "AI panel inside its disclosure");

// Scene Stager first in the selector (Jason, 2026-12-18): staging
// the room is the first thing a host does, classic and Talk alike.
assert.ok(TAIL.indexOf('id="scoutViewNavItem"') < TAIL.indexOf("Map &amp; Rate"),
    "classic menu lists Scene Stager before every other view");
assert.match(SRC, /VIEW_ORDER = \["scout", "setter", "scribe", "safety", "map", "list", "pasteback"\]/,
    "selector order: Scene Stager, Setter, Scribe, Sentinel, Hypermap, Hot List");

// 2026-12-18 squish round: one Scene guide disclosure, clipboard
// entry, pulse+contacts in GibberWear setup, safe signal in monitor,
// redundant room buttons gone.
assert.ok(!VIEWS.includes('id="sentinelGuideSetupDisclosure"'), "no nested guide setup triangle");
assert.ok(VIEWS.includes('id="gwGuideClipboardBtn"'), "Enter from clipboard button");
assert.match(VIEWS, /<!-- Review revised guide commented out[^>]*<button[^>]*id="gwImportStewardBtn"/, "revised-guide entry commented out, dormant");
assert.ok(!/<button[^>]*id="gwGuideClipboardBtn"[^>]*review/i.test(VIEWS), "clipboard button no longer promises review");
assert.ok(!VIEWS.includes('Import revised guide'), "confusing import label gone");
assert.ok(VIEWS.indexOf('id="gwGuidePulseMin"') < VIEWS.indexOf('id="gwListenToggle"'),
    "check-in pulse grouped in GibberWear setup");
assert.ok(VIEWS.indexOf('id="safetyContactsTitle"') < VIEWS.indexOf('id="gwListenToggle"'),
    "emergency contacts grouped in GibberWear setup");
assert.ok(VIEWS.indexOf('id="gwOutputDisclosure"') < VIEWS.indexOf('id="safetySignalButton"') &&
    VIEWS.indexOf('id="safetySignalButton"') < VIEWS.indexOf('id="gwMismatchBanner"'),
    "safe signal tucked under GibberWear monitor");
assert.ok(!VIEWS.includes('id="stewardRoomPrepareGuide"'), "prepare-guide duplicate removed");
assert.ok(!VIEWS.includes('id="stewardRoomOpenDeviceRoom"'), "open-plan button removed (auto on entry)");
assert.ok(!VIEWS.includes('data-pipeline-room-action'), "pipeline open-agenda button removed");

assert.equal((VIEWS.match(/data-sx-sex-only/g) || []).length, 4,
    "contacts/check-in timer/pre/post-scene are Sex-only");

// BYOK autofill (Jason, 2026-12-18): Chrome paired unnamed search
// (username-like) with password key and filled search with the key,
// and its formless-login heuristic popped a save-password prompt
// after unrelated re-renders (connecting the chat AI). The key field
// is masked text now (-webkit-text-security): dots, no password
// semantics, no popup; type=password only as a no-masking fallback.
const HEAD = readFileSync("app/html/00-head.html", "utf8");
const HOT = readFileSync("app/html/02-hot-list.html", "utf8");
assert.match(HEAD, /<input[^>]*name="capades-search-input"[^>]*type="search"[^>]*autocomplete="off"[^>]*id="searchInput"/, "main search typed/named/no-autofill");
assert.match(HOT, /<input[^>]*autocomplete="off"[^>]*name="capades-outline-search"[^>]*type="search"[^>]*id="outlineSearch"/, "outline search named/no-autofill");
assert.match(VIEWS, /<input[^>]*data-lpignore="true"[^>]*name="capades-ai-key-input"[^>]*type="text"[^>]*id="aiKeyInput"[^>]*autocomplete="off"[^>]*-webkit-text-security: disc/, "key input masked text, manager-ignored, not a password field");
assert.ok(!/type="password"/.test(VIEWS), "no password field anywhere in views (Chrome popup trigger)");
const BYOK = readFileSync("app/js/modules/10b-ai-byok-core.js", "utf8");
assert.match(BYOK, /CSS\.supports\("-webkit-text-security", "disc"\)[\s\S]{0,120}keyInputEl\.type = "password"/, "password fallback only where CSS masking unsupported");
const BROKER = readFileSync("site-tree/ai-keys.capades.io/index.html", "utf8");
assert.ok(!/type="password"/.test(BROKER), "broker key fields are masked text too");
assert.equal((BROKER.match(/class="key-input"/g) || []).length, 7, "all 7 broker key inputs masked");
assert.ok(!/<form[\s>]/.test(HEAD + HOT + VIEWS), "no form pairs search with key");
console.log("talk-ui: all assertions passed");
