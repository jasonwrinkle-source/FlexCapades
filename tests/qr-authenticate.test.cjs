// QR authenticate (2026-12-19): device signing only, ONE code.
// Profile travels by Discord share/file; the signed QR authorizes
// the scanning device to modify / join as that profile.
const { readFileSync } = require("node:fs");
const { roomSource } = require("./helpers/family-source.cjs");
const { join } = require("node:path");
const assert = require("node:assert/strict");
const root = join(__dirname, "..");
const conv = (readFileSync(join(root, "app/js/modules/06ca-fetlife-stage.js"), "utf8") + readFileSync(join(root, "app/js/modules/06cb-qr-import.js"), "utf8") + readFileSync(join(root, "app/js/modules/06cc-sentinel-share.js"), "utf8") + readFileSync(join(root, "app/js/modules/06cd-import-dispatch.js"), "utf8"));
assert.match(conv, /sxQrAuthenticate/, "sender exists");
assert.match(conv, /CAPAUTH1:/, "auth envelope marker");
assert.doesNotMatch(conv, /CAPSYNC1:|Sync profile via QR/, "no profile-carrying QR sync");
assert.match(conv, /verifyDeviceAuth\(env && env\.profileUuid, env && env\.device\)/, "receiver verifies signature");
assert.match(conv, /signature did not verify — device not authenticated/, "fail closed");
assert.doesNotMatch(conv, /sxSyncAvatarDataUrl/, "no avatar payload");
const room = roomSource();
assert.match(room, /function signDeviceAuth/, "device signing");
assert.match(room, /capades-device-auth-v1/, "auth signing text");
assert.match(room, /enrollProfileDevice\(profileUuid, fp\)/, "sender device enrolled on receipt");
assert.match(room, /authenticateThisDevice\(profileUuid\)/, "receiving device authenticated");
const about = (readFileSync(join(root, "app/js/modules/06d3a-profile-about-projection.js"), "utf8") + readFileSync(join(root, "app/js/modules/06d3b-local-sample-details.js"), "utf8"));
assert.match(about, /"QR authenticate"/, "one button in Edit profile");
console.log("qr-authenticate: ok");
