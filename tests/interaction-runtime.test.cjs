"use strict";
/* Interaction runtime (wired in Phase 2 integration, 2026-12-21):
   tests/interaction-runtime.php exercises the real mcp/lib.php
   interaction privacy/lifecycle/acknowledgement/consent/close
   paths against a disposable copy of the whole mcp/ directory.
   It silently broke when its two-file copy list fell behind
   lib.php's requires; the script now copies mcp/*.php whole and
   this wrapper runs it in the suite so it cannot rot unwired
   again. PHP absence fails, never skips, unless CAP_ALLOW_NO_PHP=1
   (same contract as mcp-php-parse / php-behavior-harness). */
const assert = require("node:assert");
const path = require("node:path");
const { spawnSync } = require("node:child_process");
const { requirePhp } = require("./helpers/php-harness.cjs");

const php = requirePhp();
if (php === null) {
  console.log("ok interaction-runtime (waived, CAP_ALLOW_NO_PHP=1)");
} else {
  const r = spawnSync(php, [path.join(__dirname, "interaction-runtime.php")],
    { encoding: "utf8" });
  assert.strictEqual(r.status, 0,
    `interaction-runtime.php: ${r.stdout}${r.stderr}`);
  assert.ok(r.stdout.includes(
    "Interaction privacy, lifecycle, acknowledgements, consent and close passed"),
    r.stdout);
  console.log("ok interaction-runtime");
}
