/* Tool registry single source (refactor Phase 2, slice A):
   tools/list, the scope gate and tools/call dispatch are generated
   from site-tree/public_html/mcp-server/tool-registry.php (one ordered
   scope+handler table; definitions in tool-schema.php and the
   owning modules). Pins: tools/list byte-identical to the
   pre-registry endpoint (sha256 captured from the base tree before
   the refactor), listing order, auth gating and unknown-tool
   wording unchanged, and the registry harness's
   listed <=> scoped <=> dispatchable drift checks. */
"use strict";
const assert = require("node:assert");
const { spawn, spawnSync } = require("node:child_process");
const { createHash } = require("node:crypto");
const fs = require("node:fs");
const path = require("node:path");
const { requirePhp } = require("./helpers/php-harness.cjs");
const root = path.join(__dirname, "..");
const docroot = path.join(root, "site-tree/public_html");
const port = 18941 + Math.floor(Math.random() * 400);

/* Pre-registry tools/list body (id 1), captured 2026-12-21 from the
   base tree: 81478 bytes, sha256 c94579ff... The pin below is the
   same body after fresh main's mail self-service enrollment changed
   the mail_claim/mail_send definitions (82355 bytes): integration
   verified byte-identical tools/list against fresh main before and
   after Phase 2. Any description, schema, order or security-scheme
   change must update this pin deliberately. */
/* Updated 2026-12-25: 49 tools (+room_wait), 86663 bytes;
   bind_room description carries facilitator_name/switch rules. */
/* Updated 2026-12-25 (mail retention): 86897 bytes; mail_send
   gains kind mail|ruling|decision + retention wording. */
/* Updated 2026-12-27 (P1 PHP 8.3 verify): 52 tools (+record_conversation,
   conversation_record, sage_protocol; 92988 bytes). */
/* Updated 2026-12-27 (conversation capture): 53 tools
   (+search_topics cross-map bridge), 93975 bytes; SHA pin
   recomputed with php 8.4.14 static lane at push time. */
const TOOLS_LIST_SHA256 =
  "f831026e2e41875346fcfd0b821718f891be909aeda52f291d23296e5fff5d27";
const ORDER = [
  "interaction_write", "interaction_events", "mail_claim", "mail_send",
  "mail_inbox", "mail_read", "mail_ack", "mail_thread", "gap_report",
  "calendar_availability", "calendar_decree", "calendar_respond",
  "propose_collect", "life_group", "reason_source", "topic_evidence",
  "show_visual", "room_aggregate", "define", "session_artifact",
  "room_staff_thread", "guide_share", "host_announce", "cohost_finder",
  "show_topic", "speak_to_room", "answer_private_ask", "flow_ledger",
  "director_steer", "tabletop_panel", "tabletop_choice", "tabletop_dice",
  "record_breadcrumb", "record_note", "record_meta_feedback",
  "record_rating", "list_topics", "search_topics", "bind_room", "room_status", "room_wait",
  "update_room_config", "highlight_reasons", "propose_rating",
  "propose_topic", "get_ratings", "breakout_decision", "carryover_status",
  "answer_parked_question", "record_conversation", "conversation_record",
  "export_receipt", "sage_protocol",
];

/* Registry harness: invariant + drift + generated scope/dispatch. */
const phpExec = requirePhp();
if (phpExec) {
  const harness = spawnSync(phpExec,
    [path.join(__dirname, "mcp-tool-registry-harness.php")],
    { encoding: "utf8" });
  assert.strictEqual(harness.status, 0,
    `registry harness: ${harness.stdout} ${harness.stderr}`);
  assert.ok(harness.stdout.includes("ok mcp-tool-registry harness tools=53"),
    harness.stdout);
}

/* Source shape: the hand-kept trio is gone from mcp.php; the table
   lives once in the registry, inline definitions in the schema. */
const mcp = fs.readFileSync(path.join(docroot, "mcp-server/mcp.php"), "utf8");
const registry = fs.readFileSync(
  path.join(docroot, "mcp-server/tool-registry.php"), "utf8");
const schema = fs.readFileSync(
  path.join(docroot, "mcp-server/tool-schema.php"), "utf8");
assert.ok(!mcp.includes("function cap_module_call("),
  "cap_module_call retired into generated dispatch");
assert.ok(!mcp.includes("'mail_send' => 'capades.write'"),
  "scope map retired from mcp.php");
assert.ok(mcp.includes("require __DIR__ . '/tool-registry.php'"),
  "mcp.php loads the registry");
for (const name of ORDER) {
  const rows = registry.split(`'${name}' => ['scope' =>`).length - 1;
  assert.strictEqual(rows, 1, `registry row once: ${name}`);
}
assert.strictEqual(
  (schema.match(/\['name' => '[a-z_]+',/g) || []).length, 28,
  "28 inline definitions in tool-schema.php (+search_topics)");

async function rpc(method, params) {
  const r = await fetch(`http://127.0.0.1:${port}/mcp-server/mcp.php`, {
    method: "POST", headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ jsonrpc: "2.0", id: 1, method, params }),
  });
  const text = await r.text();
  return { status: r.status, text, body: text ? JSON.parse(text) : null };
}

(async () => {
  if (!phpExec) {
    console.log("ok mcp-tool-registry (static pins only, CAP_ALLOW_NO_PHP=1)");
    return;
  }
  const srv = spawn(phpExec,
    ["-S", `127.0.0.1:${port}`, "-t", docroot], { stdio: "ignore" });
  try {
    await new Promise((res) => setTimeout(res, 800));
    const list = await rpc("tools/list", {});
    assert.strictEqual(list.status, 200, "tools/list 200");
    assert.strictEqual(
      createHash("sha256").update(list.text).digest("hex"),
      TOOLS_LIST_SHA256, "tools/list byte-identical to pre-registry");
    assert.deepStrictEqual(
      list.body.result.tools.map((t) => t.name), ORDER, "listing order");

    /* Scope gate generated from the registry: read and write tools
       both refuse anonymous calls with the linking error. */
    for (const name of ["show_topic", "bind_room", "mail_inbox"]) {
      const call = await rpc("tools/call", { name, arguments: {} });
      assert.strictEqual(call.status, 401, `${name} anonymous 401`);
      assert.strictEqual(call.body.result.isError, true,
        `${name} auth isError`);
    }
    /* Unknown tool: no scope, dispatch refuses with old wording. */
    const unknown = await rpc("tools/call",
      { name: "no_such_tool", arguments: {} });
    assert.strictEqual(unknown.body.result.isError, true, "unknown isError");
    assert.ok(unknown.body.result.content[0].text
      .includes("unknown tool: no_such_tool"), "unknown wording kept");
    console.log("ok mcp-tool-registry tools=53 byte-stable");
  } finally { srv.kill(); }
})().catch((e) => { console.error(e); process.exit(1); });
