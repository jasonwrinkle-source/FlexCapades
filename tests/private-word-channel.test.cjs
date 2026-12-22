// Private word channel (2026-12-18, Jason): host/cofacilitator to
// one participant, pairwise sealed, never broadcast — quiet word
// instead of public callout; DM private information. Reply allowed.
const test = require("node:test");
const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
const ROOM = readFileSync("app/js/modules/10h-sentinel-room.js", "utf8");
const RELAY = readFileSync("site-tree/public_html/hosted/api/relay.php", "utf8");
test("relay accepts whisper kind", () => assert.ok(RELAY.includes("'whisper'")));
test("whisper sealed pairwise to addressed phone only", () => {
  assert.ok(ROOM.includes('s.post("whisper", msg, targetId, k)'));
  assert.ok(ROOM.includes("pairwiseKey(s.pair.privateKey, pub)"));
  assert.ok(ROOM.includes("if (env.to !== this.me) break;"));
});
test("sender authority: host, subgroup facilitator, or reply", () => {
  assert.ok(ROOM.includes("env.from === this.hostId"));
  assert.ok(ROOM.includes("env.from === wGroup.facilitatorId"));
  assert.ok(ROOM.includes("if (!wFromAuthority && !wReply) break;"));
  assert.ok(ROOM.includes("whisperTargets(s).indexOf(targetId) < 0"));
});
test("never forwarded to MCP room record", () => {
  const seg = ROOM.slice(ROOM.indexOf("function sendWhisper"), ROOM.indexOf("function whisperListHtml"));
  assert.ok(!seg.includes("mcpPost") && !seg.includes("host_comment"));
});
test("UI panel both host and guest", () => {
  assert.ok(ROOM.includes("messageHtml(s) + ixHtml(s)"), "one merged message form in Respond drawer");
  assert.ok(ROOM.includes('value="__steward__"'), "Steward AI-alone recipient option");
  assert.ok(ROOM.includes('value="__host_facilitator__"'), "Host + facilitator recipient option");
  assert.ok(ROOM.includes("data-room-send-message"));
});
