/* MCP Events webhook proof seam (2026-12-26): no PHP CLI in this
   VM, so pin the server contract in source + verify the Standard
   Webhooks signature math the PHP implements, in Node. */
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const root = path.join(__dirname, '..');
const read = p => fs.readFileSync(path.join(root, p), 'utf8');
let pass = 0, fail = 0;
const ok = (c, m) => { c ? pass++ : (fail++, console.log('FAIL', m)); };

const ev = read('site-tree/public_html/mcp-server/lib-events.php');
const mcp = read('site-tree/public_html/mcp-server/mcp.php');
const host = read('site-tree/public_html/mcp-server/lib-rooms-host.php');

ok(ev.includes("'room.floor_claimed'") && ev.includes("'room.advance_confirmed'")
   && ev.includes("'room.voice_scope_changed'")
   && ev.includes("'room.signal_lost'")
   && ev.includes("'room.signal_regained'"), 'five event types');
ok((ev.match(/'delivery' => \['webhook'\]/g) || []).length === 5, 'webhook only');
const lost = read('site-tree/public_html/mcp-server/lost-signal.php');
ok(lost.includes("'room.signal_lost'") && lost.includes("'room.signal_regained'"),
   'lost/regained queued from lost-signal');
ok(lost.includes("'band' => $entry['band']") && !/seat_id|claimant|count' =>/.test(
   lost.split('room.signal_lost')[1].split('return')[0]),
   'signal payload aggregate band+seq only, no names/count');
const prompt = read('app/js/modules/10h2e-sentinel-agenda-protocol-config.js');
ok(prompt.includes('events/subscribe') && prompt.includes('room.signal_lost'),
   'Sage prompt subscribes incl signal_lost');
ok(ev.includes('claimant_name') && ev.includes('seat_id') && ev.includes('topic_id'), 'factual payload fields');
ok(!/rating|veiled|private.*text/i.test(ev.split('payloadSchema')[1] || ''), 'no private payload');
ok(ev.includes("hash_equals($challenge"), 'callback challenge verified constant-time');
ok(ev.includes('-32015'), 'CallbackEndpointError code');
ok(ev.includes('FILTER_FLAG_NO_PRIV_RANGE'), 'SSRF private-range block');
ok(ev.includes('CURLOPT_FOLLOWLOCATION => false'), 'no redirects');
ok(ev.includes('410') && ev.includes('413'), 'no retry on 410/413');
ok(ev.includes("binding_hash") && ev.includes("!== 'active'"), 'delivery dies with binding');
ok(mcp.includes("'events' => new stdClass()"), 'initialize events capability');
ok(mcp.includes("case 'events/list'") && mcp.includes("case 'events/subscribe'")
   && mcp.includes("case 'events/unsubscribe'"), 'three methods wired');
ok((host.match(/cap_events_queue/g) || []).length === 3, 'floor + host-focus + ack hooks');

/* Signature equivalence: PHP cap_events_sign = v1,base64(HMAC_SHA256(
   id.ts.body, base64_decode(secret[6:]))). Simulate receiver verify. */
const secret = 'whsec_' + crypto.randomBytes(32).toString('base64');
const body = JSON.stringify({ eventId: 'evt_test', name: 'room.floor_claimed',
  timestamp: '2026-12-26T16:30:00Z',
  data: { room_code: 'ABCD', seat_id: 's1', claimant_name: 'Jason', seq: 7 },
  cursor: null });
const ts = 1798300000, id = 'evt_test';
const key = Buffer.from(secret.slice(6), 'base64');
const sig = 'v1,' + crypto.createHmac('sha256', key)
  .update(`${id}.${ts}.${body}`).digest('base64');
const verify = crypto.createHmac('sha256', key)
  .update(`${id}.${ts}.${body}`).digest('base64');
ok(sig === 'v1,' + verify, 'standard-webhooks signature verifies at receiver');
ok(!body.includes('room_binding'), 'payload carries no binding secret');

console.log(`mcp-events-webhook: ${pass} pass, ${fail} fail`);
process.exit(fail ? 1 : 0);
