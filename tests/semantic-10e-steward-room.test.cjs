// Semantic extraction (2026-12-22): the in-app Steward room moved
// verbatim out of 10e-setter-ai-byok.js (where it sat nested inside
// the Setter AI sxInit) into its own feature-pack module,
// 10e1-steward-room.js, registering its own sxInit. This test pins
// the split (room only in 10e1, Setter Phase 0 controls + neg-guide
// init only in 10e), the five re-bound closure deps, and the room's
// open -> consent -> start -> ask behavior through the new module
// alone. Integration (build-bundle.py parts + FEATURE_PARTS) is
// pinned by the parent landing, not here: until 10e1 is in the
// feature pack the built app has no Steward room.
const assert = require("node:assert/strict");
const fs = require("node:fs");
const vm = require("node:vm");

const setter = fs.readFileSync("app/js/modules/10e-setter-ai-byok.js", "utf8");
const room = fs.readFileSync("app/js/modules/10e1-steward-room.js", "utf8");
const negGuide = (fs.readFileSync("app/js/modules/10e0a-neg-guide-generate.js", "utf8") + fs.readFileSync("app/js/modules/10e0b-neg-guide-esign-forms.js", "utf8"));

// --- structure: the room lives in exactly one module ---
assert.equal((room.match(/\(function initStewardRoom\(\) \{/g) || []).length, 1,
  "steward room IIFE exactly once in 10e1");
assert.ok(!setter.includes("initStewardRoom"),
  "10e no longer contains the steward room");
assert.ok(!setter.includes("sxOpenStewardRoom ="),
  "10e no longer assigns sxOpenStewardRoom");
assert.equal((room.match(/window\.SX\.sxOpenStewardRoom =/g) || []).length, 1,
  "10e1 assigns sxOpenStewardRoom exactly once");
assert.match(room, /window\.SX\.sxInit\(function initStewardRoomModule\(\) \{/,
  "10e1 registers its own sxInit");
assert.match(setter, /extracted to 10e1-steward-room\.js/,
  "10e carries the extraction pointer");
// Setter-side Steward Phase 0 controls and neg-guide init stay in 10e.
assert.match(setter, /function refreshSetterStewardDisclosure\(\)/);
assert.match(setter, /setterCopyStewardBtn\.addEventListener/);
assert.match(setter, /\/\/ Negotiation guide panel init/);
assert.ok(!room.includes("refreshSetterStewardDisclosure"),
  "Phase 0 disclosure did not move with the room");

// --- the five re-bound closure deps ---
assert.match(room, /var core = window\.SX\.sxAiByokCore;/);
assert.match(room, /var guideText = document\.getElementById\("setterPlayGuideText"\);/);
assert.match(room, /var modelSelect = document\.getElementById\("setterGeminiModel"\);/);
assert.match(room, /var providerSelect = document\.getElementById\("setterAiProvider"\);/);
assert.match(room, /return core\.getActiveProvider\(providerSelect\);/);
// negGuideParticipantIds is a verbatim copy of 10e's; pin them equal
// so the copy cannot silently drift from the original.
function extractFn(src, name) {
  const start = src.indexOf("  function " + name + "() {");
  assert.ok(start >= 0, name + " present");
  const end = src.indexOf("\n  }\n", start);
  assert.ok(end > start, name + " closes");
  return src.slice(start, end + 5);
}
assert.equal(extractFn(room, "negGuideParticipantIds"),
  extractFn(negGuide, "negGuideParticipantIds"),
  "negGuideParticipantIds copy matches 10e0 verbatim");

// --- line-length convention in both edited modules ---
for (const [name, src] of [["10e", setter], ["10e1", room]]) {
  const long = src.split("\n").filter((l) => l.length > 500);
  assert.equal(long.length, 0, name + " has no >500-char lines");
}

// --- behavior: run 10e1 alone under vm ---
const nodes = new Map();
function node(id) {
  if (!nodes.has(id)) {
    const el = {
      value: "", checked: false, disabled: false, hidden: false,
      selectedIndex: -1, children: [], listeners: {}, attrs: {},
      dataset: {},
      replaceChildren() { this.children = []; },
      appendChild(x) { this.children.push(x); },
      addEventListener(k, v) { this.listeners[k] = v; },
      setAttribute(k, v) { this.attrs[k] = v; },
      removeAttribute(k) { delete this.attrs[k]; },
      hasAttribute(k) { return k in this.attrs; },
      click() { if (typeof this.onclick === "function") this.onclick(); },
    };
    if (id !== "stewardRoom") {
      el.showModal = function () { this.open = true; };
      el.close = function () { this.open = false; };
    }
    nodes.set(id, el);
  }
  return nodes.get(id);
}
const requests = [];
const promptOpts = [];
const data = {
  nextRev: 1, operation: "cross", names: ["A", "B"],
  disclosure: "0 private notes", guideText: "guide",
};
const sxDialogMock = {
  open: (d) => { d.hidden = false; d.setAttribute("open", ""); d.open = true; },
  close: (d) => { d.removeAttribute("open"); d.hidden = true; d.open = false; },
  openById: (id) => sxDialogMock.open(node(id)),
  closeById: (id) => sxDialogMock.close(node(id)),
};
let initFn = null;
const ctx = {
  document: {
    getElementById: node,
    createElement: () => ({
      children: [], listeners: {}, dataset: {},
      appendChild(x) { this.children.push(x); },
      addEventListener(k, v) { this.listeners[k] = v; },
    }),
    createTextNode: (s) => s,
  },
  window: {
    SX: {
      sxInit: (fn) => { initFn = fn; },
      sxAiByokCore: {
        getActiveProvider: (sel) => (sel ? sel.value : "gemini") || "gemini",
        resolveApiKey: async () => "test",
        streamTextGeneration: async (p) => {
          requests.push(p);
          return { totalText: "A useful question", hitTokenLimit: false };
        },
      },
      sxSetterParticipantIds: () => ["a", "b"],
      sxSceneStewardPromptData: (opts) => { promptOpts.push(opts); return data; },
      sxBuildSceneStewardPrompt: () => "safe system prompt",
      sxPauseGuideIfRunning: () => {},
      sxDialog: sxDialogMock,
      sxStewardEngine: {
        extractDelimitedGuideBlock: () => null,
        getGuideState: () => ({ text: "guide" }),
        openImportDialog: () => {},
      },
    },
    confirm: () => true,
    alert: () => {},
  },
  AbortController, setTimeout, clearTimeout,
};
vm.runInNewContext(room, ctx);
assert.equal(typeof initFn, "function", "module registered an sxInit callback");
initFn();
const e = (k) => node("stewardRoom" + k);
assert.equal(typeof ctx.window.SX.sxOpenStewardRoom, "function",
  "sxOpenStewardRoom assigned by 10e1 init");
assert.equal(typeof node("setterOpenStewardRoom").onclick, "function",
  "Setter entry button wired");
assert.equal(typeof node("scribeOpenStewardRoom").onclick, "function",
  "Scribe entry button wired");

// Re-bound deps carry live DOM values: guide text, participants,
// provider, and model all come from the Setter panel nodes.
node("setterPlayGuideText").value = "guide-from-setter";
node("setterAiProvider").value = "openai";
node("setterGeminiModel").value = "model-x";
node("setterOpenStewardRoom").onclick();
assert.ok(promptOpts.length >= 1, "room prepared prompt data on open");
assert.deepEqual(promptOpts[0].castIds, ["a", "b"],
  "participants resolved through the copied negGuideParticipantIds");
assert.equal(promptOpts[0].guideText, "guide-from-setter",
  "guide text read from the re-bound guideText node");
e("Consent").checked = true;
e("Start").onclick();
assert.equal(e("Active").hidden, false, "room starts after consent");
e("Speaker").value = "A";
e("Turn").value = "A question";
e("Send").onclick();
e("Ask").onclick();
setTimeout(() => {
  assert.equal(requests.length, 1, "one provider request");
  assert.equal(requests[0].provider, "openai",
    "provider read live from the Setter provider select");
  assert.equal(requests[0].model, "model-x",
    "model read from the re-bound modelSelect node");
  assert.equal(requests[0].systemPrompt, "safe system prompt");
  console.log("PASS: semantic-10e-steward-room extraction structure + behavior");
}, 20);
