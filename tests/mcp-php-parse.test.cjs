/* MCP PHP parse pins (2026-12-21): info.php carried an
   unparenthesized nested ternary, a PHP 8 parse fatal. lib.php
   requires info.php, so every MCP call 500d with an empty body.
   Pin the shape out of every MCP module, lint with a real php
   binary when one is available, and pin that packaging requires
   every module lib.php loads. */
"use strict";
const assert = require("node:assert");
const fs = require("node:fs");
const path = require("node:path");
const { spawnSync } = require("node:child_process");
const root = path.join(__dirname, "..");
const mcpDir = path.join(root, "site-tree/public_html/mcp");
const modules = fs.readdirSync(mcpDir).filter((f) => f.endsWith(".php"));
assert.ok(modules.includes("info.php"), "info.php present");
for (const mod of modules) {
  const text = fs.readFileSync(path.join(mcpDir, mod), "utf8");
  assert.ok(!/:\s*\$[A-Za-z_][A-Za-z0-9_]*\s*===?[^?;]*\?/.test(text),
    `${mod}: no unparenthesized nested ternary`);
}
const php = process.env.PHP_BIN || "php";
for (const mod of modules) {
  const r = spawnSync(php, ["-l", path.join(mcpDir, mod)],
    { encoding: "utf8" });
  if (r.error && r.error.code === "ENOENT") break; // no php here; shape pin above still guards
  assert.strictEqual(r.status, 0, `${mod} php -l: ${r.stdout}${r.stderr}`);
}
const lib = fs.readFileSync(path.join(mcpDir, "lib.php"), "utf8");
const packager = fs.readFileSync(
  path.join(root, "packaging-scripts/package-deploy.py"), "utf8");
assert.ok(packager.includes("Missing MCP module lib.php requires"),
  "packaging gate requires every module lib.php loads");
for (const m of lib.matchAll(/require_once __DIR__ \. '\/([a-z0-9-]+\.php)'/g)) {
  assert.ok(modules.includes(m[1]), `lib.php requires shipped ${m[1]}`);
}
console.log("ok mcp-php-parse");
