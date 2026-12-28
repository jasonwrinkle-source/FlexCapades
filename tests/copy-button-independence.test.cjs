// Paired copy buttons flip independently (Jason, 2026-12-20,
// live Quest Sentinel screenshot): Copy prompt + Interview Me in
// the Connect chat AI (MCP) panel BOTH flipped to "Copied ✓"
// when either was pressed, because copyMcpPrompt rewrote the
// label of every button matching the pair selector. The pressed
// button is now threaded through; only it flips, and its reset
// timer/label live on that button alone.
//
// Behavioral: drive the real copyMcpPrompt with a stub host
// session, a live (dummy) binding, and a stub clipboard, then
// assert pressing one button leaves the other's label untouched
// (success, failure, and no-button programmatic copy). Text pins
// cover the click wiring and the other paired copy surfaces
// audited for the same shared-state pattern.
"use strict";
const assert = require("node:assert");
const { roomSource } = require("./helpers/family-source.cjs");
const fs = require("node:fs");
const path = require("node:path");
const root = path.join(__dirname, "..");
const read = (p) => fs.readFileSync(path.join(root, p), "utf8");
const room = require("../app/js/modules/10h-sentinel-room.js");

let clipboardOk = true;
Object.defineProperty(globalThis, "navigator", {
  value: { clipboard: { writeText: async () => {
    if (!clipboardOk) throw new Error("blocked");
  } } },
  configurable: true,
});
// copyMcpPrompt -> collectAgenda reads window.SX (browser global);
// stub it after require so the shell boot path stays out of Node.
global.window = { SX: { SX_ACTIVE_SKIN: "questcapades" },
  location: { hostname: "x" } };
room._ui.session = { role: "host", agenda: null, questions: [],
  info: { skin: "questcapades" } };
room._ui.mcp = { bindingCode: "dummy-binding", skin: "questcapades",
  stopped: false, serverContract: false, mcpRoomCode: null };
room._ui.root = null;
const card = { querySelector: () => null };

(async () => {
  const copyBtn = { textContent: "Copy prompt for AI" };
  const interviewBtn = { textContent: "Interview Me" };

  // Press Copy prompt: only it flips.
  await room._copyMcpPrompt(card, copyBtn);
  assert.strictEqual(copyBtn.textContent, "Copied ✓");
  assert.strictEqual(interviewBtn.textContent, "Interview Me",
    "pressing Copy prompt must not flip Interview Me");

  // Per-button reset restores only that button's own label.
  room._setCopyBtnLabel(copyBtn, null);
  assert.strictEqual(copyBtn.textContent, "Copy prompt for AI");
  assert.strictEqual(interviewBtn.textContent, "Interview Me");

  // Press Interview Me: only it flips.
  await room._copyMcpPrompt(card, interviewBtn);
  assert.strictEqual(interviewBtn.textContent, "Copied ✓");
  assert.strictEqual(copyBtn.textContent, "Copy prompt for AI",
    "pressing Interview Me must not flip Copy prompt");
  assert.ok(copyBtn._copyLabelTimer != null &&
    interviewBtn._copyLabelTimer != null &&
    copyBtn._copyLabelTimer !== interviewBtn._copyLabelTimer,
    "each button carries its own reset timer");
  room._setCopyBtnLabel(interviewBtn, null);
  assert.strictEqual(interviewBtn.textContent, "Interview Me");

  // Failure flips only the pressed button too.
  clipboardOk = false;
  await room._copyMcpPrompt(card, copyBtn);
  assert.strictEqual(copyBtn.textContent, "Copy failed — see below");
  assert.strictEqual(interviewBtn.textContent, "Interview Me");
  clipboardOk = true;
  room._setCopyBtnLabel(copyBtn, null);

  // Programmatic copy with no pressed button flips neither.
  await room._copyMcpPrompt(card, null);
  assert.strictEqual(copyBtn.textContent, "Copy prompt for AI");
  assert.strictEqual(interviewBtn.textContent, "Interview Me");

  clearTimeout(copyBtn._copyLabelTimer);
  clearTimeout(interviewBtn._copyLabelTimer);

  // Wiring pins: handlers pass the pressed button; the shared
  // pair-selector label rewrite is gone.
  const src = roomSource();
  assert.doesNotMatch(src,
    /querySelectorAll\("\[data-room-mcp-copy\],\[data-room-interview-me\]"\)/,
    "no shared pair label updater");
  assert.match(src, /copyAgentPrompt\("host", card, t\.closest\("\[data-room-mcp-copy\]"\)\)/);
  assert.doesNotMatch(src, /data-room-interview-me/,
    "Interview Me button retired; the conversation door remains (Jason 2026-12-28)");
  assert.match(src, /copyMcpPrompt\(card, t\)/,
    "breakout copy flips only its own button");
  assert.match(src, /copyPromptForAi: function \(pressedBtn\)/);
  assert.match(src, /copyAgentPrompt\("host", slot, copyBtn\)/,
    "Stager Connect buttons pass the pressed button itself");
  assert.match(read("app/js/modules/05b5-interview-me.js"),
    /room\.copyPromptForAi\(pressedBtn\)/,
    "Hot List Interview Me passes its own button");

  // Other paired surfaces audited, verified independent (no
  // shared copied flag / label updater): stance-set header
  // (Copy stance set / Copy prose prompt / Download), Agreements
  // and session-plan headers report through a status line only
  // via sxCopyText and never rewrite a button label.
  const setter = (read("app/js/modules/06d1a-export-dialog-opener.js") + read("app/js/modules/06d1b-export-pasteback-viewer-crop.js"));
  for (const id of ["copyOpSet", "copyOpSetProse", "copyNegotiation",
                    "copyNegotiationGuide"]) {
    assert.match(setter, new RegExp('byId\\("' + id + '"\\)'),
      id + " handler present");
  }
  assert.doesNotMatch(setter, /Copied ✓|_origLabel/,
    "stance/Agreements/session-plan buttons share no label state");
  // copyTextWithFeedback flips exactly the one buttonEl passed.
  const byok = read("app/js/modules/10b-ai-byok-core.js");
  assert.match(byok, /buttonEl\.textContent = flashLabel/);
  assert.doesNotMatch(byok, /querySelectorAll\([^)]*copy/);
  // NovelAI field copies are exclusive by design: all reset to
  // "Copy", only the pressed field shows "Copied".
  const compat = (read("app/js/modules/05-compat-a-scribe-dialog.js") + read("app/js/modules/05-compat-b-export-share.js"));
  assert.match(compat,
    /all\("\[data-copy-novelai\]"\)\.forEach\(e => e\.textContent = "Copy"\), t\.textContent = s \? "Copied" : "Retry"/);

  console.log("copy-button-independence: PASS");
})().catch((e) => { console.error(e); process.exit(1); });
