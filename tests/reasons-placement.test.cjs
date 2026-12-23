// Reasons placement (Jason 2026-12-13): pole hovertip is concise plain
// text (no multi-select), a person's reasons list on the placard, and
// conversation-matched reasons ride the receipt to On Deck confirm.
const { readFileSync } = require("node:fs");
const vm = require("node:vm");
const assert = require("node:assert/strict");
const read = p => readFileSync(new URL("../" + p, require("node:url").pathToFileURL(__filename)), "utf8");

function extract(src, name) {
    const start = src.indexOf(`function ${name}(`);
    assert.ok(start >= 0, name);
    let i = src.indexOf("{", src.indexOf(")", start)), depth = 0, inStr = null, esc = false;
    for (; i < src.length; i++) {
        const ch = src[i];
        if (inStr) { if (esc) esc = false; else if (ch === "\\") esc = true; else if (ch === inStr) inStr = null; continue; }
        if (ch === '"' || ch === "'" || ch === "`") { inStr = ch; continue; }
        if (ch === "/" && src[i + 1] === "/") { i = src.indexOf("\n", i); continue; }
        if (ch === "/" && src[i + 1] === "*") { i = src.indexOf("*/", i + 2) + 1; continue; }
        if (ch === "{") depth++;
        else if (ch === "}" && --depth === 0) return src.slice(start, i + 1);
    }
    throw new Error("unterminated " + name);
}

// Minimal DOM stub.
function el(tag) {
    return { tag, children: [], className: "", textContent: "", hidden: false, attrs: {},
        appendChild(c) { this.children.push(c); return c; },
        append(...cs) { cs.forEach(c => this.children.push(c)); },
        replaceChildren() { this.children = []; },
        setAttribute(k, v) { this.attrs[k] = v; },
        addEventListener(k, fn) { (this.listeners ||= {})[k] = fn; } };
}
const research = { support: { reasonList: [
    { id: "R:t:support#1", text: "first reason" },
    { id: "R:t:support#2", text: "second reason" },
    { id: "R:t:support#3", text: "third reason" },
    { id: "R:t:support#4", text: "fourth reason must not show in the tip" } ] } };

// --- Hovertip brief: top 3, plain text, no buttons ---
const outline = (read("app/js/modules/03d5a-outline-render-guided-hotlist.js") + read("app/js/modules/03d5b-outline-render-open-close-tooltip-arm.js"));
assert.ok(!outline.includes("ui-tooltip--reasons"), "interactive reasons tooltip class is gone");
assert.ok(!outline.includes("click to select yours"), "multi-select wording is gone");
const ctx1 = { window: { SX: { SX_RESEARCH_FOR_TOPIC: () => research } }, document: { createElement: el } };
vm.createContext(ctx1);
vm.runInContext(extract(outline, "sxPoleReasonsFor") + "\n" + extract(outline, "sxRenderPoleReasonsBrief"), ctx1);
const def = el("span");
ctx1.sxRenderPoleReasonsBrief(def, { dataset: { tooltipTopicId: "t", tooltipPoleKey: "support" } }, null);
const wrap = def.children[0];
assert.equal(wrap.className, "ui-tooltip-reasons-brief");
assert.equal(wrap.children.length, 4, "head + top 3 reasons only");
assert.ok(wrap.children.every(c => c.tag === "div"), "no buttons in the hovertip");
assert.ok(!JSON.stringify(wrap).includes("fourth reason"), "fourth reason not in tip");

// --- Placard list: selected + inferred, remove clears ---
const placardHtml = read("app/html/07-placard.html");
assert.ok(placardHtml.includes('id="markReasons"') && placardHtml.includes("Your reasons"));
const sync = read("app/js/modules/03e1a-placard-sync.js");
const store = { "R:t:support#1": { weight: 100, source: "manual", flank: "advocacy" },
                "R:t:support#2": { weight: 60, source: "steward-inferred", flank: null },
                "R:t:support#3": { weight: 0, source: "manual" } };
const wrapEl = el("div"), listEl = el("ul");
const cleared = [];
const ctx2 = {
    window: { SX: { SX_RESEARCH_FOR_TOPIC: () => research },
        __sxGetReasonWeights: () => store,
        __sxClearReasonWeight: (pid, tid, rid) => { cleared.push(rid); delete store[rid]; } },
    document: { createElement: el, getElementById: id => id === "markReasons" ? wrapEl : listEl },
    sxActiveProfileId: () => "you",
    sxPoleLine: () => "Support — brief",
};
ctx2.window.__sxGetReasonWeights = () => store;
vm.createContext(ctx2);
vm.runInContext(extract(sync, "sxRenderPlacardReasons"), ctx2);
ctx2.sxRenderPlacardReasons("t");
assert.equal(wrapEl.hidden, false);
assert.equal(listEl.children.length, 2, "zero-weight reason omitted");
assert.ok(listEl.children[0].children[0].textContent.includes("first reason"));
assert.ok(listEl.children[0].children[1].textContent.includes("selected by you"));
assert.ok(listEl.children[1].children[1].textContent.includes("inferred"));
listEl.children[0].children[2].listeners.click();
assert.deepEqual(cleared, ["R:t:support#1"], "remove clears the weight");
assert.equal(listEl.children.length, 1, "list re-renders after remove");

// --- Receipt path wiring ---
const interview = read("app/js/modules/05b5-interview-me.js");
assert.ok(interview.includes("sxPredictedReasonsInstruction"), "Interview Me asks for the reasons block");
const mapTalk = (read("app/js/modules/05b3a-zero-profile-selection.js") + read("app/js/modules/05b3b-zero-profile-pasteback-parse.js") + read("app/js/modules/05b3c-zero-profile-pending-write.js"));
const promptCore = read("app/js/modules/05b0b-prompt-core.js");
assert.ok(promptCore.includes("Match reasons to what this person actually said"), "prompt matches reasons to the person's words");
assert.ok(mapTalk.includes("{ confirmed: true }"), "On Deck confirm is an explicit confirmed write");
const state = read("app/js/modules/02j-profile-state.js");
assert.ok(state.includes("!(opts && opts.confirmed)"), "manual guard yields only to explicit confirm");

console.log("reasons-placement: all assertions passed");
