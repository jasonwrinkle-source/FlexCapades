// Refactor split 2026-12-22: neg-guide/e-sign cluster out of
// 10e-setter-ai-byok.js into 10e0a-neg-guide-generate.js +
// 10e0b-neg-guide-esign-forms.js (loaded
// immediately before 10e, internal window.__sxNegGuide bridge,
// create(deps) called at the cluster's original inline point),
// and mountGroupBuilder out of 10g-cast-builder-evaluate.js into
// 10g0-cast-builder-group-builder.js (loaded before 10g1/10g,
// internal window.__sxCastBuilderGroupBuilder bridge, deps
// passed explicitly). Pins behavior/surface under Node stubs:
// signature lock -> mark-complete -> sign -> unlock -> void on
// text change, mode/label/key-refresh wiring, group-builder
// mount/render/save through its deps, the unchanged
// window.__sxCastBuilder surface, and fail-loud load order.
// Bundle integration (parts[]/FEATURE_PARTS) is the parent's.
const assert = require("node:assert/strict");
const fs = require("node:fs");
const vm = require("node:vm");

const NEG = ["app/js/modules/10e0a-neg-guide-generate.js",
  "app/js/modules/10e0b-neg-guide-esign-forms.js"];
const SETTER = "app/js/modules/10e-setter-ai-byok.js";
const GROUP = "app/js/modules/10g0-cast-builder-group-builder.js";
const CORE = "app/js/modules/10g1-cast-builder-evaluate-core.js";
const UI = "app/js/modules/10g-cast-builder-evaluate.js";
const negSrc = NEG.map((p) => fs.readFileSync(p, "utf8")).join("");
const setterSrc = fs.readFileSync(SETTER, "utf8");
const groupSrc = fs.readFileSync(GROUP, "utf8");
const coreSrc = fs.readFileSync(CORE, "utf8");
const uiSrc = fs.readFileSync(UI, "utf8");

// --- structure: each cluster lives in exactly one module ---
assert.match(negSrc, /function negGuideSceneUnlockState\(\)/);
assert.match(negSrc, /function refreshNegGuideSignatures\(\)/);
assert.ok(!setterSrc.includes("function negGuideSceneUnlockState"),
  "e-sign gate no longer defined in 10e");
assert.ok(!setterSrc.includes("function refreshNegGuideSignatures"),
  "signature refresh no longer defined in 10e");
assert.match(setterSrc, /window\.__sxNegGuide\.create\(/);
assert.match(groupSrc, /function mountGroupBuilder\(host\)/);
assert.ok(!uiSrc.includes("function mountGroupBuilder"),
  "group builder no longer defined in 10g");
assert.match(uiSrc, /window\.__sxCastBuilderGroupBuilder\.create\(/);
for (const [name, src] of [["10e", setterSrc], ["10e0", negSrc],
    ["10g", uiSrc], ["10g0", groupSrc]]) {
  assert.equal(src.split("\n").filter((l) => l.length > 500).length, 0,
    name + " has no >500-char lines");
}

// --- generic DOM stub ---
class El {
  constructor(tag) {
    this.tagName = String(tag || "div").toUpperCase();
    this.children = []; this.dataset = {}; this.style = {};
    this.attrs = {}; this.listeners = {}; this.options = [];
    this.value = ""; this.textContent = ""; this.hidden = false;
    this.disabled = false; this.checked = false; this.id = "";
    this.className = ""; this._html = ""; this._qs = {};
    const classes = new Set();
    this.classList = {
      toggle: (c, on) => { if (on) classes.add(c); else classes.delete(c); },
      add: (c) => classes.add(c), remove: (c) => classes.delete(c),
      contains: (c) => classes.has(c),
    };
  }
  set innerHTML(v) { this._html = v; if (v === "") this.children = []; }
  get innerHTML() { return this._html; }
  get firstChild() { return this.children[0] || null; }
  get firstElementChild() { return this.children[0] || null; }
  appendChild(x) { this.children.push(x); return x; }
  insertBefore(x) { this.children.unshift(x); return x; }
  remove() {}
  focus() {}
  scrollIntoView() {}
  click() {
    (this.listeners.click || []).forEach((fn) => fn({ target: this }));
    if (typeof this.onclick === "function") this.onclick();
  }
  addEventListener(k, fn) {
    (this.listeners[k] = this.listeners[k] || []).push(fn);
  }
  setAttribute(k, v) { this.attrs[k] = String(v); }
  getAttribute(k) { return k in this.attrs ? this.attrs[k] : null; }
  hasAttribute(k) { return k in this.attrs; }
  removeAttribute(k) { delete this.attrs[k]; }
  querySelector(sel) {
    if (!this._qs[sel]) this._qs[sel] = new El("div");
    return this._qs[sel];
  }
  querySelectorAll(sel) {
    const m = /^\[([a-z-]+)\]$/.exec(sel);
    const out = [];
    const walk = (el) => el.children.forEach((c) => {
      if (m && c.hasAttribute && c.hasAttribute(m[1])) out.push(c);
      if (c.children) walk(c);
    });
    walk(this);
    return out;
  }
}
function makeDocument() {
  const nodes = new Map();
  return {
    nodes,
    getElementById(id) {
      if (!nodes.has(id)) { const el = new El("div"); el.id = id; nodes.set(id, el); }
      return nodes.get(id);
    },
    createElement: (tag) => new El(tag),
    createTextNode: (s) => s,
    querySelectorAll: () => [],
    querySelector: () => null,
    body: new El("body"),
  };
}
function findAll(el, pred, out) {
  out = out || [];
  (el.children || []).forEach((c) => {
    if (pred(c)) out.push(c);
    findAll(c, pred, out);
  });
  return out;
}

// ============================================================
// 10e0 alone: bridge, create(deps), signature behavior
// ============================================================
{
  const document = makeDocument();
  const keyUpdates = [];
  const stored = { "key:gemini": "saved-key" };
  const core = {
    getActiveProvider: (sel) => (sel && sel.value) || "gemini",
    getStorageKey: (p) => "key:" + p,
    getStoredOrInputKey: () => "",
    brokerHasKey: () => false,
    updateKeyUI: (el, prov, hasKey, noun) =>
      keyUpdates.push([el && el.id, prov, hasKey, noun]),
    loadSavedKey: () => {},
    bindKeyControls: () => {},
  };
  const ctx = vm.createContext({
    document, console, setTimeout, clearTimeout,
    SexcapadesRuntime: {
      Storage: { local: { get: (k) => stored[k] || null, set: () => {} } },
      TimerManager: { setTimeout: (fn) => setTimeout(fn, 0) },
    },
    window: {
      SX: {
        sxSetterParticipantIds: () => ["a", "b"],
        sxErrLog: () => {},
      },
      addEventListener: () => {},
    },
  });
  vm.runInContext(negSrc, ctx);
  assert.deepEqual(Object.keys(ctx.window.__sxNegGuide), ["create"],
    "10e0 publishes only the internal bridge");
  assert.equal(ctx.window.SX.sxActiveSkinIsSex, undefined,
    "no cluster side effects before create()");

  document.getElementById("negotiationProfiles").textContent = "Alice + Bob";
  document.getElementById("negotiationPanel").dataset.negotiationGuide =
    "GUIDE TEXT v1";
  const keyStatus = document.getElementById("setterKeyStatus");
  const api = ctx.window.__sxNegGuide.create({
    core, keyStatus,
    guideText: document.getElementById("setterPlayGuideText"),
    getActiveProvider: () => "gemini",
    setterIsModeration: () => false,
    negGuideIsSexSkin: () => true,
    setterDialogOpen: () => true,
  });
  assert.deepEqual(Object.keys(api), [
    "negGuidePlayBtn", "negGuideProviderSelect", "negGuideModelSelect",
    "negGuideKeyCtx", "playGuideTextareaEl", "negGuideRefreshKeyUILight",
    "negGuideLoadSavedKey", "negGuideSyncGenerateLabel", "negGuideSetMode",
    "negGuideParticipantIds", "negGuideParticipantNames",
    "negGuideSceneUnlockState", "negGuideCheckPlanPlayedThrough",
    "refreshNegGuideSignatures",
  ], "create() return surface");
  assert.equal(api.negGuideKeyCtx.emptyNoun, "scene guide");
  assert.equal(api.negGuideKeyCtx.keyStatus.id, "setterKeyStatus",
    "shared key status node, same storage surface as before");
  assert.equal(typeof ctx.window.SX.sxHandleGuideRevision, "function");
  assert.equal(ctx.window.SX.sxActiveSkinIsSex(), true);

  // Participants, unlock gate before signing.
  assert.deepEqual(api.negGuideParticipantIds(), ["a", "b"]);
  assert.deepEqual(JSON.parse(JSON.stringify(api.negGuideParticipantNames())), ["Alice", "Bob"]);
  let unlock = api.negGuideSceneUnlockState();
  assert.equal(unlock.unlocked, false);
  assert.deepEqual(JSON.parse(JSON.stringify(unlock.missing.map((p) => p.name))), ["Alice", "Bob"]);
  assert.equal(ctx.window.SX.sxGetSignedPlayGuideState().sigCount, 0);

  // Mode + label + key refresh through deps.
  api.negGuideSetMode("readable");
  assert.equal(document.getElementById("negGuideModeReadableBtn")
    .getAttribute("aria-pressed"), "true");
  assert.equal(api.negGuidePlayBtn.hidden, true,
    "plan-only play button hidden in readable mode");
  api.negGuideSetMode("plan");
  assert.equal(api.negGuidePlayBtn.hidden, false);
  api.negGuideSyncGenerateLabel();
  assert.equal(document.getElementById("negGuideGenerateBtn").textContent,
    "Pick your AI", "no key -> setup label, via core dep");
  api.negGuideRefreshKeyUILight();
  assert.deepEqual(keyUpdates[keyUpdates.length - 1],
    ["setterKeyStatus", "gemini", true, "scene guide"],
    "key refresh reads the same storage key via core dep");

  // Signature flow: locked -> mark complete -> sign both -> unlock.
  const sigSection = document.getElementById("negGuideSignatureSection");
  api.refreshNegGuideSignatures();
  let markBtn = findAll(sigSection,
    (c) => c.textContent === "Mark conversation complete")[0];
  assert.ok(markBtn, "locked form offers mark-complete, no sign inputs");
  assert.equal(findAll(sigSection,
    (c) => c.getAttribute && c.getAttribute("data-sig-typed") !== null).length,
    0, "no typed-name inputs while locked");
  markBtn.click();
  for (const name of ["Alice", "Bob"]) {
    const typed = findAll(sigSection,
      (c) => c.getAttribute && c.getAttribute("data-sig-typed") !== null);
    const signBtns = findAll(sigSection, (c) => c.textContent === "Sign");
    assert.ok(typed.length && signBtns.length, "sign row rendered for " + name);
    typed[0].value = name;
    signBtns[0].click();
  }
  unlock = api.negGuideSceneUnlockState();
  assert.equal(unlock.unlocked, true, "both signed the written guide");
  assert.deepEqual(JSON.parse(JSON.stringify(unlock.perProfile.map((p) => p.form))), ["guide", "guide"]);
  assert.equal(ctx.window.SX.sxGetSignedPlayGuideState().sigCount, 2);

  // Guide text change voids signatures and re-locks.
  document.getElementById("negotiationPanel").dataset.negotiationGuide =
    "GUIDE TEXT v2";
  api.refreshNegGuideSignatures();
  assert.equal(api.negGuideSceneUnlockState().unlocked, false,
    "signatures void when the signed text changes");
  assert.equal(ctx.window.SX.sxGetSignedPlayGuideState().sigCount, 0);
  assert.ok(findAll(sigSection,
    (c) => c.textContent === "Mark conversation complete")[0],
    "completion voided with the text change: locked again");
}

// ============================================================
// 10e0 + 10e integration; 10e alone fails loud
// ============================================================
function setterContext(withNeg) {
  const document = makeDocument();
  document.getElementById("negotiationDialog").hidden = true;
  const bound = [];
  const intervals = [];
  let initFn = null;
  const ctx = vm.createContext({
    document, console, setTimeout, clearTimeout, alert: () => {},
    navigator: {},
    setInterval: (fn, ms) => { intervals.push(ms); return intervals.length; },
    SexcapadesRuntime: {
      Storage: { local: { get: () => null, set: () => {} } },
      TimerManager: { setTimeout: (fn) => setTimeout(fn, 0) },
    },
    window: {
      SX: {
        sxInit: (fn) => { initFn = fn; },
        sxAiByokCore: {
          getActiveProvider: (sel) => (sel && sel.value) || "gemini",
          getStorageKey: (p) => "key:" + p,
          getStoredOrInputKey: () => "",
          brokerHasKey: () => false,
          updateKeyUI: () => {},
          loadSavedKey: () => {},
          bindKeyControls: (c) => bound.push(c),
        },
        sxSetterParticipantIds: () => ["a", "b"],
        sxErrLog: () => {},
      },
      addEventListener: () => {},
    },
  });
  if (withNeg) vm.runInContext(negSrc, ctx);
  vm.runInContext(setterSrc, ctx);
  return { ctx, document, bound, intervals, init: () => initFn() };
}
{
  const s = setterContext(true);
  s.init();
  assert.equal(typeof s.ctx.window.SX.sxSetterSyncGenerateLabel, "function");
  assert.equal(typeof s.ctx.window.SX.sxActiveSkinIsSex, "function",
    "create() ran during 10e init (cluster exports assigned)");
  assert.equal(s.bound.length, 2, "both key contexts bound (scene + neg)");
  assert.equal(s.bound[1].emptyNoun, "scene guide");
  assert.equal(s.document.getElementById("negGuideModePlanBtn")
    .getAttribute("aria-pressed"), "true", "init tail set plan mode");
  assert.ok(s.intervals.includes(1000), "signature refresh poll registered");
  assert.ok(s.intervals.includes(500), "playback sync poll registered");
}
{
  const s = setterContext(false);
  assert.throws(() => s.init(), /reading 'create'/,
    "10e without 10e0 must fail loud, never half-init");
}

// ============================================================
// 10g0 alone: mount/render/save through explicit deps
// ============================================================
{
  const document = makeDocument();
  let mountedPanel = null;
  const origGet = document.getElementById.bind(document);
  document.getElementById = (id) =>
    id === "groupBuilderPanel" ? mountedPanel : origGet(id);
  const saves = [];
  let entries = [];
  let planningRenders = 0;
  const ctx = vm.createContext({
    document, console, setTimeout, clearTimeout,
    SexcapadesRuntime: {
      Storage: { local: { get: () => null, set: () => {} } },
      TimerManager: { setTimeout: (fn) => setTimeout(fn, 0) },
    },
    window: {
      SX: { sxErrLog: () => {} },
      __sxCastBuilderHost: {
        profiles: () => [
          { id: "a", name: "A<lice>", uuid: "u-a" },
          { id: "b", name: "Bob", uuid: "u-b" },
        ],
      },
    },
  });
  vm.runInContext(groupSrc, ctx);
  assert.deepEqual(Object.keys(ctx.window.__sxCastBuilderGroupBuilder),
    ["create"], "10g0 publishes only the internal bridge");
  const mountGroupBuilder = ctx.window.__sxCastBuilderGroupBuilder.create({
    preregStore: () => ({
      loadPreregistered: () => entries,
      savePreregistered: (list) => { entries = list; saves.push(list); },
      preregisteredContributedTopics: () => [],
    }),
    escHtml: (s) => String(s == null ? "" : s)
      .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;"),
    renderPlanningSummaries: () => { planningRenders++; },
  });
  assert.equal(mountGroupBuilder.name, "mountGroupBuilder");
  assert.equal(mountGroupBuilder.length, 1);

  const host = new El("div");
  const panel = mountGroupBuilder(host);
  mountedPanel = panel;
  assert.equal(panel.id, "groupBuilderPanel");
  assert.equal(host.children[0], panel, "panel inserted at host top");
  assert.match(panel.innerHTML, /Start room/);
  assert.equal(typeof panel.__sxRenderGroup, "function");
  const profilesHtml = panel.querySelector("[data-group-profiles]").innerHTML;
  assert.match(profilesHtml, /A&lt;lice&gt;/, "escHtml dep applied to names");
  assert.match(profilesHtml, /Host · Recording as/, "top profile is Host");
  assert.equal(saves.length, 1, "render staged the listed profile");
  assert.deepEqual(saves[0].map((e) => [e.profileLocalId, e.sharingScope]),
    [["b", "private"]], "host excluded, co-host staged private by default");

  // Scope change drives save() -> preregStore + planning summaries.
  const target = new El("select");
  target.value = "group";
  target.matches = () => false;
  target.getAttribute = (k) =>
    k === "data-group-scope-profile" ? "b" : null;
  (panel.listeners.change || []).forEach((fn) => fn({ target }));
  assert.equal(entries[0].sharingScope, "group");
  assert.equal(planningRenders, 1,
    "renderPlanningSummaries dep called on save");
  assert.equal(mountGroupBuilder(host), undefined,
    "second mount is a no-op once the panel exists");
}

// ============================================================
// 10g0 + 10g1 + 10g: public surface unchanged; missing 10g0
// fails loud
// ============================================================
{
  const ctx = vm.createContext({ window: {}, console });
  vm.runInContext(groupSrc, ctx);
  vm.runInContext(coreSrc, ctx);
  vm.runInContext(uiSrc, ctx);
  const api = ctx.window.__sxCastBuilder;
  assert.deepEqual(Object.keys(api),
    ["evaluate", "ROLES", "version", "mountPanel", "mountGroupBuilder",
     "renderPlanningSummaries", "renderProfileChips"],
    "surface keys and order unchanged");
  assert.equal(api.version, 2);
  assert.equal(api.mountGroupBuilder.name, "mountGroupBuilder");
  assert.equal(api.evaluate,
    ctx.window.__sxCastBuilderEvaluateCore.evaluate);
  assert.equal(api.ROLES, ctx.window.__sxCastBuilderEvaluateCore.ROLES);
}
{
  const ctx = vm.createContext({ window: {}, console });
  vm.runInContext(coreSrc, ctx);
  assert.throws(() => vm.runInContext(uiSrc, ctx),
    /reading 'create'/,
    "10g without 10g0 must fail loud");
}

console.log("PASS: refactor-10e-10g-split (neg-guide/e-sign sign flow + " +
  "void-on-change, 10e integration + fail-loud, group-builder " +
  "mount/render/save via deps, __sxCastBuilder surface unchanged)");
