/* Schema rent + cache stability (2026-12-21): Jason ruled NO
   terseness — full descriptions stay; instead tools/list and
   initialize must be byte-stable (deterministic, no timestamps or
   per-user content) so client prompt caching can hit, with ETag /
   private,no-cache revalidation. Toolset-scoped endpoints
   (?tools= / /mcp/collab etc.) let non-deferring clients list only a
   subset. Default endpoint must keep listing all tools (existing
   connectors), unknown sets fall back to full, never empty. */
"use strict";
const assert = require("node:assert");
const { spawn } = require("node:child_process");
const path = require("node:path");
const root = path.join(__dirname, "..");
const docroot = path.join(root, "site-tree/public_html");
const port = 18791 + Math.floor(Math.random() * 500);
async function rpc(query, method, headers = {}) {
  const r = await fetch(`http://127.0.0.1:${port}/mcp/mcp.php${query}`, {
    method: "POST", headers: { "Content-Type": "application/json", ...headers },
    body: JSON.stringify({ jsonrpc: "2.0", id: 1, method, params: {} }),
  });
  const text = await r.text();
  return { status: r.status, headers: r.headers, text,
    bytes: Buffer.byteLength(text),
    body: text ? JSON.parse(text) : null };
}
(async () => {
  const srv = spawn(process.env.PHP_BIN || "php",
    ["-S", `127.0.0.1:${port}`, "-t", docroot], { stdio: "ignore" });
  try {
    await new Promise((res) => setTimeout(res, 800));
    const full = await rpc("", "tools/list");
    assert.strictEqual(full.body.result.tools.length, 46, "default lists all 46");
    assert.ok(full.bytes < 80000, `tools/list full-description budget: ${full.bytes} bytes`);
    const expect = { room: 30, solo: 9, collab: 15, info: 8 };
    for (const [set, n] of Object.entries(expect)) {
      const r = await rpc(`?tools=${set}`, "tools/list");
      assert.strictEqual(r.body.result.tools.length, n, `${set} subset`);
      assert.ok(r.bytes < full.bytes, `${set} cheaper than full`);
    }
    const route = await rpc("?route=collab", "tools/list");
    assert.strictEqual(route.body.result.tools.length, 15, "path-form collab");
    const bogus = await rpc("?tools=bogus", "tools/list");
    assert.strictEqual(bogus.body.result.tools.length, 46, "unknown set falls back full");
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
    const init = await rpc("?tools=collab", "initialize");
    assert.ok(init.body.result.instructions.length < 1000,
      "subset instructions are short");
    console.log(`ok mcp-schema-rent full=${full.bytes}B`);
  } finally { srv.kill(); }
})().catch((e) => { console.error(e); process.exit(1); });
