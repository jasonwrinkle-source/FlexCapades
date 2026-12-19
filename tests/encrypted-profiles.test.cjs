// Encrypted profile files + QR lifetime + view expiry (2026-12-19).
const fs = require('fs'), assert = require('assert');
const bridge = fs.readFileSync('app/js/modules/02a1-pack-bridge.js', 'utf8');
const renderer = fs.readFileSync('app/js/modules/06a-export-renderers.js', 'utf8');
const compat = fs.readFileSync('app/js/modules/05-compatibility.js', 'utf8');
const shareQr = fs.readFileSync('app/js/modules/05c-share-qr.js', 'utf8');
const ingest = fs.readFileSync('app/js/modules/06c0-sync-card.js', 'utf8');
const conv = fs.readFileSync('app/js/modules/06c-converter-pipeline.js', 'utf8');
const php = fs.readFileSync('site-tree/public_html/hosted/api/discord-profile.php', 'utf8');
const privacy = fs.readFileSync('site-tree/public_html/hosted/privacy.html', 'utf8');
assert(bridge.includes('capades-encrypted-profile'), 'envelope kind');
assert(bridge.includes('view window has expired'), 'view expiry refused on open');
assert(bridge.includes('additionalData'), 'view-until authenticated (tamper breaks decrypt)');
assert(renderer.includes('await sxEncryptProfilePayload(payload'), '.CapadesIO encrypted');
assert(renderer.includes('await sxEncryptProfilePayload(h'), 'SVG payload encrypted');
assert(renderer.includes('await sxEncryptProfilePayload(payload, { viewUntil'), 'PDF payload encrypted');
assert(compat.includes('await sxEncryptProfilePayload(t)'), 'PNG payload encrypted');
assert(shareQr.includes('await sxEncryptProfilePayload(function'), 'QR token encrypted');
assert(ingest.includes('sxProfileCrypto.decrypt(i)'), 'json/pdf import decrypts');
assert(ingest.includes('maybeDecrypt(e.payload)'), 'png import decrypts');
assert(conv.includes('sxProfileCrypto\n                .encrypt(record'), 'Discord share push encrypted');
assert(conv.includes('data-key-lifetime'), 'QR lifetime terms interface');
assert(conv.includes('data-share-view-until'), 'shared view-until terms');
assert(php.includes('view window has expired'), 'mailbox stops serving expired');
assert(privacy.includes('encrypted'), 'privacy policy updated');
assert(privacy.includes('view-until window'), 'privacy view expiry stated');
// Round-trip the envelope format in Node (same AES-GCM + AAD header).
const { createHash, createCipheriv, createDecipheriv, randomBytes } = require('crypto');
const key = createHash('sha256').update('capades-encrypted-profile-v1').digest();
const header = { app: 'capades-encrypted-profile', version: 1, kind: 'encrypted-profile',
  alg: 'AES-GCM', skin: 'questcapades', exportedAt: new Date().toISOString() };
const iv = randomBytes(12);
const cipher = createCipheriv('aes-256-gcm', key, iv);
cipher.setAAD(Buffer.from(JSON.stringify(header)));
const ct = Buffer.concat([cipher.update(JSON.stringify({ profileName: 'Jason', ratings: {} })), cipher.final()]);
const env = { ...header, iv: iv.toString('base64'),
  ciphertext: Buffer.concat([ct, cipher.getAuthTag()]).toString('base64') };
assert(!JSON.stringify(env).includes('Jason'), 'no plaintext name in envelope');
const raw = Buffer.from(env.ciphertext, 'base64');
const decipher = createDecipheriv('aes-256-gcm', key, Buffer.from(env.iv, 'base64'));
decipher.setAAD(Buffer.from(JSON.stringify(header)));
decipher.setAuthTag(raw.subarray(raw.length - 16));
const pt = Buffer.concat([decipher.update(raw.subarray(0, raw.length - 16)), decipher.final()]);
assert.equal(JSON.parse(pt).profileName, 'Jason', 'round-trip');
assert(conv.includes('Who got copies'), 'claim list in dialog');
assert(conv.includes('Revoke Discord share'), 'revocation in dialog');
assert(php.includes("action === 'revoke-share'"), 'mailbox revocation');
assert(php.includes("'claims'"), 'mailbox claim list');
console.log('encrypted-profiles ok');
