// Private word channel (2026-12-18, Jason): host/cofacilitator to
// one participant, pairwise sealed, never broadcast — quiet word
// instead of public callout; DM private information. Reply allowed.
const test = require("node:test");
const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
/* Phase 3 Respond/Transcript seams (2026-12-22): read
   room + seam modules as one source. */
const ROOM = readFileSync("app/js/modules/10h-sentinel-room.js", "utf8") +
  readFileSync("app/js/modules/10h17-sentinel-transcript-render.js", "utf8") +
  readFileSync("app/js/modules/10h18-sentinel-respond-render.js", "utf8") +
  readFileSync("app/js/modules/10h20-sentinel-members-render.js", "utf8") +
  readFileSync("app/js/modules/10h38-sentinel-session.js", "utf8") +
  readFileSync("app/js/modules/10h33-sentinel-whisper-tabletop.js", "utf8");
const RELAY = readFileSync("site-tree/public_html/hosted/api/relay.php", "utf8");
test("relay accepts whisper kind", () => assert.ok(RELAY.includes("'whisper'")));
test("whisper sealed pairwise to addressed phone only", () => {
  assert.ok(ROOM.includes('s.post("whisper", msg, targetId, k)'));
  assert.ok(ROOM.includes("pairwiseKey(s.pair.privateKey, pub)"));
  assert.ok(ROOM.includes("if (env.to !== this.me) return;"));
});
test("sender admitted: audience private words admitted too", () => {
  assert.ok(ROOM.includes("env.from === this.hostId"));
  assert.ok(ROOM.includes("var wAdmitted ="));
  assert.ok(ROOM.includes("if (!wAdmitted) return;"));
  assert.ok(ROOM.includes("whisperTargets(s).indexOf(targetId) >= 0"));
});
test("never forwarded to MCP room record", () => {
  const seg = ROOM.slice(ROOM.indexOf("function sendWhisper"), ROOM.indexOf("function normalizeTabletop"));
  assert.ok(!seg.includes("mcpPost") && !seg.includes("host_comment"));
});
test("UI panel both host and guest", () => {
  assert.ok(ROOM.includes("messageHtml(s, true)") &&
    ROOM.includes('breakoutDecisionHtml(s, "decision", "history")'),
    "one merged Respond form in Respond drawer");
  assert.ok(ROOM.includes('flowLedgerHtml(s, "queue") + wrapUpHtml(s)'),
    "queue + wrap-up inside the one Respond form");
  assert.ok(ROOM.includes('value="__steward__"'), "Steward AI-alone recipient option");
  assert.ok(ROOM.includes('value="__host_facilitator__"'), "Host + facilitator recipient option");
  assert.ok(ROOM.includes("data-room-send-message"));
});
