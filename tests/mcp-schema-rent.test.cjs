/* Schema rent + cache stability (2026-12-21): Jason ruled NO
   terseness and NO subsets — one full endpoint, all tools, full
   descriptions; instead tools/list and initialize must be
   byte-stable (deterministic, no timestamps or per-user content)
   so client prompt caching can hit, with ETag / private,no-cache
   revalidation. Former subset paths/queries must not filter. */
"use strict";
const assert = require("node:assert");
const { spawn } = require("node:child_process");
const path = require("node:path");
const root = path.join(__dirname, "..");
const docroot = path.join(root, "site-tree/public_html");
const port = 18791 + Math.floor(Math.random() * 500);
async function rpc(query, method, headers = {}) {
  const r = await fetch(`http://127.0.0.1:${port}/mcp-server/mcp.php${query}`, {
    method: "POST", headers: { "Content-Type": "application/json", ...headers },
    body: JSON.stringify({ jsonrpc: "2.0", id: 1, method, params: {} }),
  });
  const text = await r.text();
  return { status: r.status, headers: r.headers, text,
    bytes: Buffer.byteLength(text),
    body: text ? JSON.parse(text) : null };
}
const { requirePhp } = require("./helpers/php-harness.cjs");
(async () => {
  const php = requirePhp();
  if (!php) { console.log("ok mcp-schema-rent (waived, CAP_ALLOW_NO_PHP=1)"); return; }
  const srv = spawn(php,
    ["-S", `127.0.0.1:${port}`, "-t", docroot], { stdio: "ignore" });
  try {
    await new Promise((res) => setTimeout(res, 800));
    const full = await rpc("", "tools/list");
    assert.strictEqual(full.body.result.tools.length, 52, "default lists all 52");
    assert.ok(full.bytes < 96000 /* 52 tools (+record_conversation, conversation_record, sage_protocol), full descriptions kept (Jason: no terseness) */, `tools/list full-description budget: ${full.bytes} bytes`);
    // No subsets: query params never filter the list, and former
    // subset routes are unknown routes (404), not partial listings.
    for (const q of ["?tools=collab", "?tools=solo,info", "?toolset=room"]) {
      const r = await rpc(q, "tools/list");
      assert.strictEqual(r.body.result.tools.length, 52, `${q} does not filter`);
      assert.strictEqual(r.text, full.text, `${q} byte-identical to full`);
    }
    for (const route of ["facilitate", "solo", "collab", "info"]) {
      const r = await rpc(`?route=${route}`, "tools/list");
      assert.strictEqual(r.status, 404, `/mcp/${route} is not an endpoint`);
    }
    const names = full.body.result.tools.map((t) => t.name);
    for (const n of ["calendar_availability", "calendar_decree", "calendar_respond"])
      assert.ok(names.includes(n), `${n} in full list`);
    // Cache stability: identical requests byte-identical, strong ETag,
    // private/no-cache revalidation, 304 on If-None-Match.
    const again = await rpc("", "tools/list");
    assert.strictEqual(again.text, full.text, "tools/list byte-stable");
    const etag = full.headers.get("etag");
    assert.ok(etag && etag.startsWith('"'), "strong ETag present");
    assert.ok((full.headers.get("cache-control") || "").includes("no-cache"),
      "revalidatable, never stale");
    const reval = await rpc("", "tools/list", { "If-None-Match": etag });
    assert.strictEqual(reval.status, 304, "ETag revalidation 304");
    assert.strictEqual(reval.text, "", "304 has no body");
    const initFull = await rpc("", "initialize");
    const initAgain = await rpc("", "initialize");
    assert.strictEqual(initAgain.text, initFull.text, "initialize byte-stable");
    assert.strictEqual(initFull.body.result.capabilities.tools.listChanged, false,
      "static list declared honestly");
    const initQ = await rpc("?tools=collab", "initialize");
    assert.strictEqual(initQ.text, initFull.text,
      "initialize ignores subset query");
    console.log(`ok mcp-schema-rent full=${full.bytes}B`);
  } finally { srv.kill(); }
})().catch((e) => { console.error(e); process.exit(1); });
