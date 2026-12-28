"use strict";
/* P4 voice-token refactor verification (2026-12-27):
   - voice-token.php is a thin front controller (<150 lines) with an
     explicit $VOICE_ACTION_HANDLERS dispatch table (no inline action
     spaghetti) and one JSON response emitter.
   - Shared voice-token-store-lib.php owns SQLite schema, migrations,
     canonical expiry purge (voicePurgeExpired), capability claim/mint,
     and shared director normalization (voiceNormalizeDirectorRecord).
   - mcp-server/lib-rooms-sync.php shares voicePurgeExpired and
     voiceNormalizeDirectorRecord via cap_open_voice_db.
   - Fixes the single-quoted '$now' SQLite bug in assign_facilitator's
     expired-row DELETE (now bound via :now).
   - packaging-scripts/package-deploy.py scans and php-lints EVERY
     shipped .php file in the tarball (not only mcp-server/) and
     verifies every voice-token.php require_once target ships. */
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const ROOT = path.join(__dirname, "..");
const read = (rel) => fs.readFileSync(path.join(ROOT, rel), "utf8");

test("P4: voice-token.php is a thin routed front controller (<150 lines)", () => {
  const entry = read("site-tree/public_html/hosted/api/voice-token.php");
  const lineCount = entry.split("\n").length;
  assert.ok(lineCount < 150, `voice-token.php should stay <150 lines, got ${lineCount}`);
  assert.ok(!/if\s*\(\s*\$action\s*===/.test(entry),
    "voice-token.php must dispatch via $VOICE_ACTION_HANDLERS, not inline if ($action === ...) chains");
  assert.equal((entry.match(/\becho json_encode\(/g) || []).length, 1,
    "single JSON response emit point in voice-token.php");

  const tableMatch = entry.match(/\$VOICE_ACTION_HANDLERS\s*=\s*\[([\s\S]*?)\];/);
  assert.ok(tableMatch, "$VOICE_ACTION_HANDLERS table declared");
  const pairs = [...tableMatch[1].matchAll(/'([a-z_]+)'\s*=>\s*'(\w+)'/g)];
  assert.equal(pairs.length, 18, "all 18 actions mapped in dispatch table");

  const handlersSrc = [
    "site-tree/public_html/hosted/api/voice-token-session-actions-lib.php",
    "site-tree/public_html/hosted/api/voice-token-facilitator-actions-lib.php",
    "site-tree/public_html/hosted/api/voice-token-private-actions-lib.php",
  ].map(read).join("\n");

  for (const [, actionName, fnName] of pairs) {
    assert.match(handlersSrc, new RegExp(`function ${fnName}\\(array \\$ctx\\): array`),
      `handler ${fnName} for action ${actionName} declared with array return type`);
  }
});

test("P4: assign_facilitator binds :now (fixes single-quoted '$now' SQLite no-op)", () => {
  const fac = read("site-tree/public_html/hosted/api/voice-token-facilitator-actions-lib.php");
  assert.ok(!fac.includes("expires_at <= $now'"),
    "no uninterpolated single-quoted $now inside SQLite DELETE");
  assert.match(fac, /DELETE FROM voice_assignments\s+WHERE session_id = :sid AND scope = :scope\s+AND expires_at <= :now/);
  assert.match(fac, /\$stmt->bindValue\(':now',\s*\$now,\s*SQLITE3_INTEGER\)/);
});

test("P4: mcp-server/lib-rooms-sync.php shares voice DB opener, expiry purge, and director normalizer", () => {
  const sync = read("site-tree/public_html/mcp-server/lib-rooms-sync.php");
  const store = read("site-tree/public_html/hosted/api/voice-token-store-lib.php");
  assert.match(store, /function voicePurgeExpired\(SQLite3 \$db, int \$now\): void/);
  assert.match(store, /function voiceNormalizeDirectorRecord\(/);
  assert.match(sync, /function cap_open_voice_db\(/);
  assert.match(sync, /voice-token-store-lib\.php/);
  assert.match(sync, /voicePurgeExpired\(\$db,\s*\$now\)/);
  assert.match(sync, /voiceNormalizeDirectorRecord\(/);
  assert.equal((sync.match(/cap_open_voice_db\(/g) || []).length, 3,
    "cap_open_voice_db declared once and used by both cap_director_steer and cap_discord_speech_queue");
});

test("P4: package-deploy.py lints EVERY shipped .php file and checks voice-token requires", () => {
  const pkg = read("packaging-scripts/package-deploy.py");
  assert.ok(!pkg.includes('if name.startswith("capades.io/public_html/mcp-server/") \\\n                and name.endswith(".php"):'),
    "PHP syntax/lint gate must not be restricted to mcp-server/ only");
  assert.match(pkg, /for name in names:\s*\n\s*if name\.endswith\("\.php"\):/);
  assert.match(pkg, /Missing hosted\/api module voice-token\.php requires/);
});
