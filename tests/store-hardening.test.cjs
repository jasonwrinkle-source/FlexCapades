/* Store hardening pins (refactor Phase 0, 2026-12-21): JSON
   stores must write temp-file + rename under a lock, never
   ftruncate the live file in place — one crash mid-write used
   to corrupt the whole store. */
"use strict";
const assert = require("node:assert");
const fs = require("node:fs");
const path = require("node:path");
const { read, pin } = require("./helpers/shared.cjs");

function phpFiles(dir) {
  const out = [];
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) out.push(...phpFiles(p));
    else if (e.name.endsWith(".php")) out.push(p);
  }
  return out;
}
const root = path.join(__dirname, "..");
for (const file of phpFiles(path.join(root, "site-tree"))) {
  const text = fs.readFileSync(file, "utf8");
  assert.ok(!text.includes("ftruncate("),
    `${path.relative(root, file)}: no ftruncate-in-place store writes`);
}
/* Phase 2 slice D: lib.php seams (oauth/rooms/ratings) read as one. */
const lib = read("site-tree/public_html/mcp-server/lib.php")
    + "\n" + read("site-tree/public_html/mcp-server/lib-oauth.php")
    + "\n" + read("site-tree/public_html/mcp-server/lib-rooms.php")
    + "\n" + read("site-tree/public_html/mcp-server/lib-ratings.php");
pin(lib, "function cap_store_lock", "MCP store has a dedicated lockfile");
pin(lib, "rename($tmp, $file)", "MCP store saves via temp + rename");
pin(lib, "cap_store_lock($name, false)",
  "MCP store reads take the shared lock");
const discord = read("site-tree/public_html/hosted/api/discord-profile.php");
pin(discord, "rename($tmp, $storeFile)",
  "discord-profile store saves via temp + rename");
pin(discord, "$storeFile . '.lock'",
  "discord-profile locks a lockfile, not the data file");
console.log("ok store-hardening");
