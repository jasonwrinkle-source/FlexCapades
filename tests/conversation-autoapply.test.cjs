// Conversation redesign (2026-12-14): AI directs, person draws
// close, future questions portable, explicit/inferred auto-apply
// with movement log + undo, uncertain waits, structured reason
// matching preferred over notes.
const { readFileSync } = require("node:fs");
const vm = require("node:vm");
const assert = require("node:assert/strict");
const src = readFileSync("app/js/modules/05b0b-prompt-core.js", "utf8") + "\n" + (readFileSync("app/js/modules/05b3a-zero-profile-selection.js", "utf8") + readFileSync("app/js/modules/05b3b-zero-profile-pasteback-parse.js", "utf8") + readFileSync("app/js/modules/05b3c-zero-profile-pending-write.js", "utf8"));
function extract(name) {
  const m = `function ${name}(`; let s = src.indexOf(m); assert.ok(s >= 0, name);
  let i = src.indexOf("{", s), d = 0, str = null, esc = false;
  for (; i < src.length; i++) { const c = src[i];
    if (str) { if (esc) esc = false; else if (c === "\\") esc = true; else if (c === str) str = null; continue; }
    if (c === '"' || c === "'" || c === "`") { str = c; continue; }
    if (c === "/" && src[i + 1] === "/") { i = src.indexOf("\n", i); continue; }
    if (c === "{") d++; else if (c === "}") { d--; if (!d) return src.slice(s, i + 1); } }
  throw new Error(name);
}

// Prompt wording: direction + contract + reason matching
const ctx = { console };
vm.createContext(ctx);
vm.runInContext('function sxPromptCoreSkinId(){return "questcapades";}', ctx);
for (const n of ["sxConversationDirectionInstruction", "sxPastebackContractInstruction", "sxParseFutureQuestions"])
  vm.runInContext(extract(n), ctx);
const dir = ctx.sxConversationDirectionInstruction();
for (const needle of ["Take the initiative", "Do not cut it short", "person draws the conversation to a close",
  "questions for pondering", "FUTURE_QUESTIONS", "Rating is your job, never theirs",
  "Reasons are matched, not paraphrased into notes", "structured reason id",
  "Notes in this prompt are working material", "portable record between AIs"])
  assert.ok(dir.includes(needle), needle);
const contract = ctx.sxPastebackContractInstruction({});
for (const needle of ["FUTURE_QUESTIONS_START", "apply automatically", "movement log", "one-tap undo",
  "Only uncertain", "match first, annotate last", "only where no existing pole reason matches"])
  assert.ok(contract.includes(needle), needle);
assert.ok(!contract.includes("provisional until that person confirms"), "no confirm gate in contract");

// Future questions parser: profiles, partial rejection
const VALID = { xqu0076: { label: "Character Mortality", poles: ["line"] }, xqu0016: { label: "High Fantasy", poles: ["give", "receive"] } };
const fq = ctx.sxParseFutureQuestions(
  "<<<FUTURE_QUESTIONS_START>>>\nPROFILE: Jason\nxqu0076 | If resurrection cost a memory?\nxbad | nope\nPROFILE: Shel\nxqu0016 | Who builds the world?\n<<<FUTURE_QUESTIONS_END>>>",
  VALID, ["Jason", "Shel"]);
assert.equal(fq.invalid, false);
assert.equal(fq.questions.length, 2);
assert.equal(fq.questions[0].profileName, "Jason");
assert.equal(fq.questions[1].profileName, "Shel");
assert.equal(fq.rejections.length, 1);

// Auto-apply engine with stubbed stores
const ratings = { jason: { xqu0016: { give: 40, receive: 10 } } };
const reasonWeights = {};
const notes = { jason: {} };
const future = [];
const actx = { console };
actx.window = {
  SX: {
    sxRecordFutureQuestion: (pid, e) => { future.push([pid, e]); return true; },
    sxClearFutureQuestion: (pid, topic, q) => {
      const i = future.findIndex(([p, e]) => p === pid && e.topic === topic && e.question === q);
      if (i >= 0) future.splice(i, 1); return true;
    },
    State: { getNotes: pid => notes[pid] || {}, raw: { notes } }
  },
  FlexcapadesStore: {
    getProfile: pid => ratings[pid] || null,
    getRating: (pid, tid) => (ratings[pid] || {})[tid] || null,
    markDirty: () => {}
  },
  __sxSetReasonWeight: (pid, tid, rid, w) => { ((reasonWeights[pid] ||= {})[tid] ||= {})[rid] = { weight: w }; return true; },
  __sxClearReasonWeight: (pid, tid, rid) => { if (reasonWeights[pid]?.[tid]) delete reasonWeights[pid][tid][rid]; return true; },
  __sxGetReasonWeights: (pid, tid) => (reasonWeights[pid] || {})[tid] || {}
};
vm.createContext(actx);
// Engine dependencies, stubbed at the same seams the app uses.
vm.runInContext(`
  function sxMapTalkSkin(){ return { id: "questcapades" }; }
  function sxMapTalkRecordedPoles(pid, tid){ var r = window.FlexcapadesStore.getRating(pid, tid); return r ? { give: r.give, receive: r.receive } : null; }
  function sxMapTalkRecordedReceptivity(){ return null; }
  function sxMapTalkRecordedAppetites(){ return null; }
  function sxMapTalkRecordedReasonWeight(pid, tid, rid){ var m = window.__sxGetReasonWeights(pid, tid); return m[rid] ? m[rid].weight : null; }
  function sxWritePredictedRating(pid, tid, poles){ var r = window.FlexcapadesStore.getProfile(pid); r[tid] = Object.assign({}, r[tid] || {}, poles); return true; }
  function sxWritePredictedReason(pid, e){ return window.__sxSetReasonWeight(pid, e.topicId, e.reasonId, e.weight); }
  function sxWritePendingAnnotation(pid, tid, stored){ var n = window.SX.State.raw.notes[pid]; (n[tid] ||= []); if (!n[tid].includes(stored)) n[tid].push(stored); return true; }
  var __sxMovementLog = {}; var __sxMovementSeq = 0;
`, actx);
for (const n of ["sxMovementLog", "sxClonePlain", "sxAutoApplyReceipt", "sxUndoMovementItem", "sxUndoMovementBatch"])
  vm.runInContext(extract(n), actx);

const res = actx.sxAutoApplyReceipt("jason", {
  ratings: [
    { topicId: "xqu0016", label: "High Fantasy", poles: { give: 75, receive: 90 }, receptivity: {}, appetites: {}, basis: "inferred", reason: "inferred: loves running" },
    { topicId: "xqu0076", label: "Character Mortality", poles: { line: -60 }, receptivity: {}, appetites: {}, basis: "uncertain", reason: "uncertain: thin" }
  ],
  weights: [{ topicId: "xqu0016", label: "High Fantasy", reasonId: "R:xqu0016:give#1", text: "building the world", weight: 80, basis: "stated" }],
  annotations: [{ topicId: "xqu0016", label: "High Fantasy", basis: "stated", text: "unmatched remainder", stored: "unmatched remainder" }],
  futureQuestions: [{ topicId: "xqu0076", label: "Character Mortality", question: "If resurrection cost a memory?" }]
});
assert.equal(res.applied, 4, "rating+reason+annotation+future applied");
assert.equal(res.waiting.length, 1, "uncertain waits");
assert.equal(ratings.jason.xqu0016.give, 75);
assert.equal(ratings.jason.xqu0076, undefined, "uncertain not applied");
assert.equal(reasonWeights.jason.xqu0016["R:xqu0016:give#1"].weight, 80);
assert.equal(JSON.stringify(notes.jason.xqu0016), JSON.stringify(["unmatched remainder"]));
assert.equal(future.length, 1);
const log = actx.sxMovementLog("jason");
assert.equal(log.length, 1);
assert.equal(log[0].items[0].before.poles.give, 40);
assert.equal(log[0].items[0].basis, "inferred");
// Undo one item restores exact prior rating; undo batch restores rest
assert.equal(actx.sxUndoMovementItem("jason", log[0].id, 0), true);
assert.equal(JSON.stringify(ratings.jason.xqu0016), JSON.stringify({ give: 40, receive: 10 }));
assert.equal(actx.sxUndoMovementBatch("jason", log[0].id), 3);
assert.equal(reasonWeights.jason.xqu0016["R:xqu0016:give#1"], undefined);
assert.equal(JSON.stringify(notes.jason.xqu0016), "[]");
assert.equal(future.length, 0);

// History: future questions backup-portable, share-stripped
const hsrc = readFileSync("app/js/modules/02j2-conversation-history.js", "utf8");
const hctx = vm.createContext({ console, window: { SX: {} }, Ve: {}, Et: "__empty__",
  vt: { jason: {}, restored: {} }, sampleProfileFlags: {}, ft: {},
  sxTouchProfile: () => {}, sxTopicPassesVeil: () => true });
vm.runInContext(hsrc, hctx);
assert.equal(hctx.sxRecordFutureQuestion("jason", { topic: "xqu0076", question: "Cost a memory?", source: "paste-back" }), true);
const backup = hctx.sxHistoryAttach({}, "jason", { mode: "backup" });
assert.equal(backup.conversationHistory.futureQuestions.length, 1);
const share = hctx.sxHistoryAttach({}, "jason", { mode: "share" });
assert.equal(share.conversationHistory, undefined, "share strips future questions with history");
assert.equal(hctx.sxHistoryRestore("restored", backup, false), true);
assert.equal(hctx.window.__sxConversationHistory.restored.futureQuestions.length, 1);

// Source wiring: direction rides predicted instruction; no manual-rating demand remains in interview prompt
assert.ok(src.includes("sxConversationDirectionInstruction(opts) : \"\""), "direction prepended");
const interview = readFileSync("app/js/modules/05b5-interview-me.js", "utf8");
assert.ok(!interview.includes("wait for me to set or confirm my rating"), "interview no manual confirm");
assert.ok(interview.includes("I draw it to a close"), "interview person closes");
const ondeck = readFileSync("app/js/modules/03d4-outline-ondeck.js", "utf8");
assert.ok(ondeck.includes("sxOnDeckMovementLog") && ondeck.includes("Undo whole batch"), "movement log UI");
console.log("conversation-autoapply ok");

// Clipboard placement (Jason 2026-12-19, supersedes 2026-12-14):
// universal paste-back reads the clipboard directly, no window,
// no paste-by-hand duplicate; failure is a floating toast.
const hotHtml = readFileSync("app/html/02-hot-list.html", "utf8");
assert.ok(hotHtml.includes('id="interviewMeButton"') && hotHtml.includes('id="doneOutlineButton"'), "Hot List Interview + Submit present");
assert.ok(!hotHtml.includes('id="sxHotListPastebackFallback"'), "no paste-by-hand duplicate on Hot List");
assert.ok(src.includes("navigator.clipboard.readText"), "clipboard reading wired");
assert.ok(src.includes("No receipt found on the clipboard."), "failure is a plain toast");
assert.ok(src.includes("return sxClipboardPasteReceipt(null, null, null);"), "universal paste-back opens no window");
assert.ok(src.includes("sxWrapCopyPasteFields") && src.includes("sx-copypaste-disclosure"), "copy/paste fields disclosure-wrapped");
const ondeckSrc = readFileSync("app/js/modules/03d4-outline-ondeck.js", "utf8");
assert.ok(ondeckSrc.includes('document.createElement("details")') && ondeckSrc.includes("sxOnDeckPastebackClipboard"), "On Deck panel collapsed disclosure + clipboard button");
console.log("clipboard-placement ok");
