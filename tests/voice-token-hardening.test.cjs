"use strict";
// LiveKit token hardening (2026-12-20): voice-token.php must mint
// tokens the facilitator worker accepts, single-use capabilities
// with rotation, explicit consent metadata, encrypted display name.
const assert = require("node:assert");
const fs = require("node:fs");
const php = fs.readFileSync(
  "site-tree/public_html/hosted/api/voice-token.php", "utf8") +
  fs.readFileSync(
    "site-tree/public_html/hosted/api/voice-token-lib.php", "utf8") +
  fs.readFileSync(
    "site-tree/public_html/hosted/api/voice-typed-asks-lib.php", "utf8");

// Microphone-only publish, no metadata self-update.
assert.match(php, /'canPublishSources' => \['microphone'\]/);
assert.match(php, /'canUpdateOwnMetadata' => false/);
assert.match(php, /'canPublishData' => false/);
assert.ok(!/'roomAdmin'|'roomCreate'|'recorder'|'hidden'/.test(php),
  "no admin/recorder/hidden grants minted");

// Consent flag in metadata, explicit per seat, default off.
assert.match(php, /'consent' => \$consent === true/);
assert.match(php, /consentGranted/);
assert.match(php, /ADD COLUMN consent INTEGER NOT NULL DEFAULT 0/);

// Single-use capability: atomic claim, replay refused, rotation.
assert.match(php, /used_at IS NULL/);
assert.match(php, /capability_spent/);
assert.match(php, /'capability_next' => \$capNext/);
assert.match(php, /\$db->changes\(\) !== 1/);

// Display name encrypted at rest, never inserted plaintext.
assert.match(php, /function storedDisplayName/);
assert.match(php, /function readDisplayName/);
assert.ok(!php.includes("bindValue(':name', $name"),
  "plaintext display name never bound into capabilities table");
assert.match(php, /bindValue\(':name', \$storedName/);

// Worker acceptance: claims in the hardened shape pass
// verifyTokenClaims; the old shape (no canPublishSources) refuses.
const { verifyTokenClaims } = require("../steward-livekit/src/worker.js");
function jwt(claims) {
  const b = (o) => Buffer.from(JSON.stringify(o)).toString("base64url");
  return b({ alg: "HS256", typ: "JWT" }) + "." + b(claims) + ".sig";
}
const now = Date.now();
const hardened = jwt({
  sub: "agent-whole", exp: Math.floor(now / 1000) + 3600,
  video: { roomJoin: true, room: "capades-ABC12-whole",
    canPublish: true, canPublishSources: ["microphone"],
    canSubscribe: true, canPublishData: false,
    canUpdateOwnMetadata: false },
  metadata: JSON.stringify({ capades: true, consent: false,
    kind: "agent", scope: "whole" }),
});
assert.strictEqual(
  verifyTokenClaims(hardened, "ABC12", "whole", now).sub, "agent-whole",
  "worker accepts hardened token shape");
const oldShape = jwt({
  sub: "agent-whole", exp: Math.floor(now / 1000) + 3600,
  video: { roomJoin: true, room: "capades-ABC12-whole",
    canPublish: true, canSubscribe: true, canPublishData: false },
});
assert.throws(() => verifyTokenClaims(oldShape, "ABC12", "whole", now),
  /token_grant_not_microphone_only/, "worker still refuses old shape");
console.log("voice-token-hardening: ok");
