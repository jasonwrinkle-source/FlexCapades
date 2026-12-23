// Share via Sentinel / Load via Sentinel / QR keys (mailbox renamed
// Sentinel 2026-12-21, Jason; voice facilitator remains Steward).
// Labels only: endpoint, QR payloads, signed formats and bot
// commands are preserved; direct QR load needs no Discord login.
const assert = require('node:assert/strict');
const { roomSource } = require("./helpers/family-source.cjs");
const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const root = join(__dirname, '..');
const conv = (readFileSync(join(root, 'app/js/modules/06ca-fetlife-stage.js'), 'utf8') + readFileSync(join(root, 'app/js/modules/06cb-qr-import.js'), 'utf8') + readFileSync(join(root, 'app/js/modules/06cc-sentinel-share.js'), 'utf8') + readFileSync(join(root, 'app/js/modules/06cd-import-dispatch.js'), 'utf8'));
const room = roomSource();
const about = (readFileSync(join(root, 'app/js/modules/06d3a-profile-about-projection.js'), 'utf8') + readFileSync(join(root, 'app/js/modules/06d3b-local-sample-details.js'), 'utf8'));
const card = (readFileSync(join(root, 'app/js/modules/05ca-share-qr-codec.js'), 'utf8') + readFileSync(join(root, 'app/js/modules/05cb-share-export-card.js'), 'utf8'));
const php = readFileSync(join(root, 'site-tree/public_html/hosted/api/discord-profile.php'), 'utf8');
const bot = readFileSync(join(root, 'discord-bot/src/bot.js'), 'utf8');
assert.match(conv, /Share via Sentinel/, 'preferred share dialog');
assert.match(conv, /Load via Sentinel/, 'load path');
assert.match(conv, /Mint permanent sync-card key/, 'permanent keys');
assert.match(conv, /Mint temporary key/, 'temporary keys');
assert.match(conv, /data-key-prev/, 'tap through keys');
assert.match(conv, /sxStewardPushQueueV1/, 'retry queue while Sentinel down');
assert.match(conv, /Auto-update Sentinel/, 'auto-update toggle');
assert.match(conv, /sxLoadFromDiscord\(offerMatch\[1\]\)/, 'sync card scan loads in one step');
assert.match(room, /capades-discord-share-v1/, 'signed share push');
assert.match(room, /capades-qr-key-v1/, 'signed key registration');
assert.match(room, /capades-profile-offer-v2/, 'v2 QR key token');
assert.match(about, /"Share via Sentinel"/, 'button in Edit profile');
assert.match(card, /Scan to load via Sentinel/, 'sync card front is Sentinel QR key');
assert.match(card, /permanent QR key/, 'sync card permanent key');
assert.match(card, /sxMintQrKey\(e, \{ mode: "permanent", label: "Sync card" \}\)/, 'generator mints permanent key');
assert.match(php, /action === 'share'/, 'mailbox share');
assert.match(php, /action === 'key'/, 'mailbox key registry');
assert.match(php, /action === 'claim' \|\| \$action === 'load'/, 'mailbox claim/load');
assert.match(php, /revoked/, 'revocation honoured');
assert.match(php, /vanilla-law/, 'Sex refused');
assert.match(bot, /setName\('keys'\)/, 'Sentinel /profile keys tracking');
assert.match(bot, /action: 'claim'/, 'bot proxies mailbox claim');
assert.match(bot, /if \(!offer\.reusable\) await offers\.claimNonce/, 'reusable keys not burned');

// Old user-facing labels are gone from the label surfaces.
for (const [name, src] of [['converter', conv], ['about', about],
    ['card', card], ['bot', bot], ['php', php]]) {
  assert.doesNotMatch(src,
    /Share to Discord|Load from Discord|load from Discord|Revoke Discord share|Share via Steward|Load via Steward|Revoke Steward share/,
    name + ': old label remains');
}
// Preserved contracts, byte-for-byte.
assert.match(conv, /https:\/\/capades\.io\/hosted\/api\/discord-profile\.php/,
  'mailbox endpoint preserved');
assert.match(conv, /profile-offer\/#/, 'QR payload preserved');
assert.match(bot, /discord-profile\.php/, 'bot endpoint preserved');
// Direct QR share/load: the load call carries only the QR code and
// this device's recipient public key — no Discord user id, login,
// OAuth or token anywhere in the load function.
const loadFn = conv.slice(conv.indexOf('async function sxLoadFromDiscord'),
  conv.indexOf('window.SX.sxLoadFromDiscord'));
assert.match(loadFn, /action: "load", code: token/, 'QR load action');
assert.match(loadFn, /recipientPub: await api\.recipientPub\(\)/,
  'sealed to this device');
assert.doesNotMatch(loadFn, /discordUserId|oauth|OAuth|login|access_token/i,
  'QR load must not need a Discord login');
// Dialog layout: the share dialog is a plain stack, so it must
// opt out of the global dialog[open] head/body grid — under that
// grid the intro paragraph is crushed and paints over the labels
// when content exceeds max-height (screenshot 2026-12-19). The
// auto-update checkbox must not take the full-width input rule.
const dialogsCss = readFileSync(
  join(root, 'app/css/components/06-compare-views-dialogs.css'), 'utf8');
assert.match(dialogsCss, /dialog\.sx-qr-sync-dialog\[open\]\{display:block\}/,
  'share dialog opts out of head/body grid');
assert.match(dialogsCss,
  /dialog\.sx-qr-sync-dialog input:not\(\[type=checkbox\]\)\{[^}]*width:100%/,
  'full-width inputs exclude the checkbox');
assert.match(dialogsCss,
  /dialog\.sx-qr-sync-dialog label:has\(>input\[type=checkbox\]\)\{display:flex/,
  'checkbox label is one row');

// QR capture, not cut-and-paste (Jason, 2026-12-19): the phone
// camera opens the profile-offer page, whose one button deep-links
// into the right map as #load-profile=<key>; the app loads it
// itself. The Share window is plain flow first (code + scan),
// everything else under Advanced.
const offerPage = readFileSync(
  join(root, 'site-tree/public_html/profile-offer/index.html'), 'utf8');
assert.match(offerPage, /Load this profile/, 'one-tap load button');
assert.match(offerPage, /#load-profile=/, 'deep link carries the key');
assert.match(offerPage, /No copying, no Discord login/,
  'landing promises no cut-and-paste');
assert.match(offerPage, /<details>[\s\S]*claim in Discord/,
  'Discord claim demoted to advanced');
assert.match(conv, /sxQrKeyDeepLink/, 'app auto-loads QR deep link');
assert.match(conv, /#load-profile=\(\[A-Za-z0-9_-\]\+\)/,
  'deep-link fragment parsed');
assert.doesNotMatch(conv, /data-load-scan|Scan their QR code/, 'no scan button in Share window (Jason ruling)');
assert.match(conv, /a = i\.filter[\s\S]*profile-offer/, 'old import scanner accepts QR key codes');
assert.match(conv, /as a separate profile/, 'separate-profile confirm');
assert.match(conv, /will not overwrite the profile you were editing/, 'no silent overwrite of edited profile');
assert.ok(conv.indexOf('QR key import cancelled') < conv.indexOf('action: "load", code: token'), 'confirm before mailbox claim spends one-claim key');
assert.match(conv, /Make a new QR code/, 'clear new-key button');
assert.match(conv, /data-key-new/, 'new-key button wired');
assert.doesNotMatch(conv, /data-key-show/, 'no re-show-spent-code path');
assert.ok(conv.indexOf('data-key-new') < conv.indexOf('<summary>Advanced'),
  'new-key button sits above Advanced');
assert.match(conv, /ALREADY USED — make a new QR code below/,
  'used one-claim code says so');
assert.match(conv, /refreshClaimedKeys/, 'claims mark used keys');
assert.match(conv, /claimedAt/, 'used state recorded locally');
assert.match(conv, /<details>\s*<summary>Advanced<\/summary>/,
  'advanced collapsed');
assert.ok(conv.indexOf('alt="QR key code"') < conv.indexOf('<summary>Advanced'),
  'the code itself sits above Advanced');
const loader = readFileSync(
  join(root, 'app/js/modules/01c-feature-loader.js'), 'utf8');
assert.match(loader, /load-profile=/, 'importer pack preloads for deep link');

console.log('discord-share-load: ok');

// Sync-card scanner specifically: camera path (sxWatchQrCamera ->
// sxImportNumberedQr offer branch) and uploaded sync-card image
// path (sxImportEmbeddedQr filter) both accept the front QR key.
assert.match(conv, /sxScanProfileQrImage\(Rx\)[\s\S]*sxImportNumberedQr\(e\)/, 'sync-card camera scanner routes QR keys to import');
assert.match(conv, /offerMatch[\s\S]*sxLoadFromDiscord\(offerMatch\[1\]\)/, 'sync-card QR key loads via Sentinel');
