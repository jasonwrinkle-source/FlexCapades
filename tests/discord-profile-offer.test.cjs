// Discord profile offer QR (2026-12-19): one QR joins Discord and
// offers the Steward-stored profile sealed to the recipient key.
const { readFileSync } = require("node:fs");
const { roomSource } = require("./helpers/family-source.cjs");
const { join } = require("node:path");
const assert = require("node:assert/strict");
const root = join(__dirname, "..");
const conv = (readFileSync(join(root, "app/js/modules/06ca-fetlife-stage.js"), "utf8") + readFileSync(join(root, "app/js/modules/06cb-qr-import.js"), "utf8") + readFileSync(join(root, "app/js/modules/06cc-sentinel-share.js"), "utf8") + readFileSync(join(root, "app/js/modules/06cd-import-dispatch.js"), "utf8"));
assert.match(conv, /sxDiscordOfferViaQr/, "offer dialog exists");
assert.match(conv, /capades\.io\/profile-offer\/#/, "single QR to landing page");
assert.match(conv, /recipientPub/, "recipient key embedded when pasted");
assert.match(conv, /capades-sealed-profile/, "sealed import recognized");
assert.match(conv, /sealed to a different recipient key/, "wrong device fails closed");
assert.match(conv, /Sex-map profiles are never offered on Discord/, "vanilla law in app");
const room = roomSource();
assert.match(room, /function signProfileOffer/, "device-signed offer token");
assert.match(room, /capades-profile-offer-v1/, "canonical offer text matches bot");
assert.match(room, /function openSealedProfile/, "recipient unseals on import");
assert.match(room, /sxRecipientIdentityV1/, "persistent recipient keypair");
const about = (readFileSync(join(root, "app/js/modules/06d3a-profile-about-projection.js"), "utf8") + readFileSync(join(root, "app/js/modules/06d3b-local-sample-details.js"), "utf8"));
assert.match(about, /Discord profile offer QR/, "button in Edit profile");
const landing = readFileSync(join(root, "site-tree/public_html/profile-offer/index.html"), "utf8");
assert.match(landing, /discord\.gg\/7Be3HVd26B/, "QR landing joins Discord");
assert.match(landing, /\/profile claim code:/, "claim command carried");
const bot = readFileSync(join(root, "discord-bot/src/bot.js"), "utf8");
assert.match(bot, /setName\('claim'\)/, "Steward claim command");
assert.match(bot, /setName\('key'\)/, "Steward key registration");
assert.match(bot, /registered this signing key/, "copied profile ID cannot authorize");
console.log("discord-profile-offer: ok");
