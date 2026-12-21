/* Schema rent (2026-12-21): tools/list was 70,859 bytes for 43 tools
   plus 12.2 KB initialize instructions, carried in every lane context.
   Terse descriptions cut it to ~58.9 KB; toolset-scoped endpoints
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
async function rpc(query, method) {
  const r = await fetch(`http://127.0.0.1:${port}/mcp/mcp.php${query}`, {
    method: "POST", headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ jsonrpc: "2.0", id: 1, method, params: {} }),
  });
  const text = await r.text();
  return { bytes: Buffer.byteLength(text), body: JSON.parse(text) };
}
(async () => {
  const srv = spawn(process.env.PHP_BIN || "php",
    ["-S", `127.0.0.1:${port}`, "-t", docroot], { stdio: "ignore" });
  try {
    await new Promise((res) => setTimeout(res, 800));
    const full = await rpc("", "tools/list");
    assert.strictEqual(full.body.result.tools.length, 46, "default lists all 46");
    assert.ok(full.bytes < 62000, `tools/list rent budget: ${full.bytes} bytes`);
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
    const init = await rpc("?tools=collab", "initialize");
    assert.ok(init.body.result.instructions.length < 1000,
      "subset instructions are short");
    console.log(`ok mcp-schema-rent full=${full.bytes}B`);
  } finally { srv.kill(); }
})().catch((e) => { console.error(e); process.exit(1); });
