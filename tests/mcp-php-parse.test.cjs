/* PHP parse gate (2026-12-21, refactor Phase 0): info.php carried
   an unparenthesized nested ternary, a PHP 8 parse fatal. lib.php
   requires info.php, so every MCP call 500d with an empty body,
   and no CI ran anything on push to catch it. Now: pin the shape
   out of every PHP file in the tree (MCP modules AND hosted API),
   lint every one with a real php binary, and fail — not skip —
   when php is absent. A lane genuinely without php may set
   CAP_ALLOW_NO_PHP=1 explicitly; CI never does. Also pin that
   packaging requires every module lib.php loads. */
"use strict";
const assert = require("node:assert");
const fs = require("node:fs");
const path = require("node:path");
const { spawnSync } = require("node:child_process");
const { phpBin } = require("./helpers/shared.cjs");
const root = path.join(__dirname, "..");

function phpFiles(dir) {
  const out = [];
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) out.push(...phpFiles(p));
    else if (e.name.endsWith(".php")) out.push(p);
  }
  return out;
}
const files = [
  ...phpFiles(path.join(root, "site-tree")),
  ...fs.readdirSync(__dirname)
    .filter((f) => f.endsWith(".php"))
    .map((f) => path.join(__dirname, f)),
].sort();
const norm = (f) => f.replace(/\\/g, "/");
assert.ok(files.length >= 28, `expected >=28 PHP files, found ${files.length}`);
assert.ok(files.some((f) => norm(f).endsWith("mcp-server/info.php")), "info.php present");
assert.ok(files.some((f) => norm(f).includes("hosted/api/")),
  "hosted PHP covered, not just MCP modules");
for (const file of files) {
  const text = fs.readFileSync(file, "utf8");
  assert.ok(!/:\s*\$[A-Za-z_][A-Za-z0-9_]*\s*===?[^?;]*\?/.test(text),
    `${path.relative(root, file)}: no unparenthesized nested ternary`);
}
const php = phpBin();
const probe = spawnSync(php, ["-v"], { encoding: "utf8" });
if (probe.error && probe.error.code === "ENOENT") {
  assert.strictEqual(process.env.CAP_ALLOW_NO_PHP, "1",
    `php binary '${php}' not found: install php or set PHP_BIN ` +
    `(CAP_ALLOW_NO_PHP=1 only on a lane genuinely without php; ` +
    `the ternary-500 class must not ship unlinted again)`);
  console.log("ok mcp-php-parse (shape pins only, CAP_ALLOW_NO_PHP=1)");
} else {
  for (const file of files) {
    const r = spawnSync(php, ["-l", file], { encoding: "utf8" });
    assert.strictEqual(r.status, 0,
      `${path.relative(root, file)} php -l: ${r.stdout}${r.stderr}`);
  }
  console.log(`ok mcp-php-parse (${files.length} files linted)`);
}
const mcpDir = path.join(root, "site-tree/public_html/mcp-server");
const modules = fs.readdirSync(mcpDir).filter((f) => f.endsWith(".php"));
const lib = fs.readFileSync(path.join(mcpDir, "lib.php"), "utf8");
const packager = fs.readFileSync(
  path.join(root, "packaging-scripts/package-deploy.py"), "utf8");
assert.ok(packager.includes("Missing MCP module lib.php requires"),
  "packaging gate requires every module lib.php loads");
for (const m of lib.matchAll(/require_once __DIR__ \. '\/([a-z0-9-]+\.php)'/g)) {
  assert.ok(modules.includes(m[1]), `lib.php requires shipped ${m[1]}`);
}
