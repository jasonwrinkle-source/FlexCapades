// PHP include-splits (2026-12-22): lib-rooms.php and mcp.php are
// shims/endpoints; bodies live in declaration-only libs. Pins the
// shape so a future edit cannot silently re-monolith or drop a lib.
"use strict";
const fs = require("node:fs");
const assert = require("node:assert/strict");
const read = (p) => fs.readFileSync(p, "utf8");
const MCP = "site-tree/public_html/mcp-server/";

const shim = read(MCP + "lib-rooms.php");
for (const lib of ["lib-rooms-setup.php", "lib-rooms-sync.php",
                   "lib-rooms-host.php"]) {
  assert.ok(shim.includes(`require_once __DIR__ . '/${lib}'`),
    `lib-rooms shim requires ${lib}`);
  const src = read(MCP + lib);
  assert.ok(src.startsWith("<?php"), `${lib} opens php`);
  assert.ok(src.includes("declare(strict_types=1)"), `${lib} strict`);
}
assert.ok(!/^function /m.test(shim), "shim declares no functions");

const endpoint = read(MCP + "mcp.php");
for (const lib of ["mcp-helpers-lib.php", "mcp-room-tools-lib.php",
                   "mcp-record-tools-lib.php"]) {
  assert.ok(endpoint.includes(`require_once __DIR__ . '/${lib}'`),
    `mcp.php requires ${lib}`);
  const src = read(MCP + lib);
  assert.ok(src.startsWith("<?php"), `${lib} opens php`);
  assert.ok(src.includes("declare(strict_types=1)"), `${lib} strict`);
}
for (const fn of ["cap_route", "call_tool", "resources_list", "handle_rpc"]) {
  assert.ok(endpoint.includes(`function ${fn}`), `endpoint keeps ${fn}`);
}
const ht = read(MCP + ".htaccess");
for (const lib of ["lib-rooms-setup", "lib-rooms-sync", "lib-rooms-host",
                   "mcp-helpers-lib", "mcp-room-tools-lib",
                   "mcp-record-tools-lib"]) {
  assert.ok(ht.includes(lib), `.htaccess denies ${lib}.php`);
}
console.log("semantic-php-splits ok");
