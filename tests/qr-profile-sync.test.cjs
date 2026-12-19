// One-button QR profile sync (2026-12-19): avatar-only payload,
// device-signed, receiver verifies + enrolls both devices.
const { readFileSync } = require("node:fs");
const { join } = require("node:path");
const assert = require("node:assert/strict");
const root = join(__dirname, "..");
const conv = readFileSync(join(root, "app/js/modules/06c-converter-pipeline.js"), "utf8");
assert.match(conv, /sxSyncProfileViaQr/, "sender exists");
assert.match(conv, /record\.photos = avatar \? \[ avatar \] : \[\]/, "non-avatar images excluded");
assert.match(conv, /CAPSYNC1:/, "sync envelope marker");
assert.match(conv, /chunkPayload\(payload, \{ chunkSize: 700 \}\)/, "numbered QR sequence");
assert.match(conv, /verifyProfileSync\(uuid, JSON\.stringify\(env\.profile\), env\.device\)/, "receiver verifies signature");
assert.match(conv, /signature did not verify — nothing imported/, "fail closed");
const room = readFileSync(join(root, "app/js/modules/10h-sentinel-room.js"), "utf8");
assert.match(room, /function signProfileSync/, "device signing");
assert.match(room, /enrollProfileDevice\(profileUuid, fp\)/, "sender device enrolled on receipt");
assert.match(room, /authenticateThisDevice\(profileUuid\)/, "receiving device authenticated");
const about = readFileSync(join(root, "app/js/modules/06d3-profile-about.js"), "utf8");
assert.match(about, /Sync profile via QR/, "one button in Edit profile");
console.log("qr-profile-sync: ok");
