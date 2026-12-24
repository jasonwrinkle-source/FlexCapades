/* MCP mail <-> git boxes bridge pins + runner behavior.
   PHP has no runtime in Clawdia's lane: server logic is pinned
   statically here; php -l + live proof are YoBiche's list.
   Runner behavior runs for real in a temp MAIL tree. */
const fs = require('fs');
const os = require('os');
const path = require('path');
const { execFileSync } = require('child_process');
const assert = require('assert');

const root = path.join(__dirname, '..');
const read = p => fs.readFileSync(path.join(root, p), 'utf8');
const bridge = read('site-tree/public_html/mcp-server/mail-bridge.php');
const admin = read('site-tree/public_html/mcp-server/mail-admin.php');
/* Phase 2 slice D: lib.php seams (oauth/rooms/ratings) read as one. */
const lib = read('site-tree/public_html/mcp-server/lib.php')
    + "\n" + read('site-tree/public_html/mcp-server/lib-oauth.php')
    + "\n" + read('site-tree/public_html/mcp-server/lib-rooms.php')
    + "\n" + read('site-tree/public_html/mcp-server/lib-ratings.php');
const doc = read('docs/collaboration/MAIL-BRIDGE.md');
const mailReadme = read('MAIL/README.md');

/* identity mapping: exact canonical lane names/dirs */
for (const [name, dir] of [['gemineigh-pc', 'Gemineigh-PC'],
  ['gemineigh', 'Gemineigh'], ['gemini', 'Gemini'],
  ['grok', 'Grok'], ['nole', 'Nole']]) {
  assert(bridge.includes(`'${name}' => '${dir}'`), `lane ${name}`);
  assert(fs.existsSync(path.join(root, 'MAIL', dir, 'new', '.gitkeep')),
    `MAIL/${dir}/new seed`);
}
assert(lib.split("require_once __DIR__ . '/mail-bridge.php';").length === 2,
  'lib requires bridge exactly once');
for (const cmd of ['bridge-enroll', 'bridge-export', 'bridge-confirm',
  'bridge-import', 'bridge-status']) {
  assert(admin.includes(cmd), `admin ${cmd}`);
}
/* seq cursor two-phase + pending holds + dedupe + no loops */
assert(bridge.includes("'seq_cursor'"), 'seq cursor');
assert(bridge.includes('function cap_bridge_confirm'), 'confirm phase');
assert(bridge.includes("bridge']['pending']"), 'held pending park');
assert(bridge.includes("bridge']['imported']"), 'import dedupe set');
assert(bridge.includes("bridge']['exported']"), 'export dedupe set');
assert(bridge.includes("($m['origin_lane'] ?? null) === $to"),
  'never export back to origin lane');
assert(bridge.includes("'origin' => 'git'"), 'import origin git');
assert(bridge.includes("'origin: mcp'"), 'export origin mcp');
assert(bridge.includes("ack_by'][$from]"), 'reply = ack');
assert(bridge.includes("'kind'") && bridge.includes('holds'),
  'holds/releases');
assert(bridge.includes('MCPMAIL-'), 'entry ids');
/* per-recipient identity end to end (YoBiche FAIL-narrow):
   entry id, exported/pending keys, confirm parsing, park loop */
assert(bridge.includes(
  "function cap_bridge_entry_id(array $m, string $recipient)"),
  'entry id takes recipient');
assert(bridge.includes("return 'MCPMAIL-' . $m['id'] . '-' . $recipient;"),
  'entry id recipient-qualified');
assert(bridge.includes('function cap_bridge_key'), 'per-recipient key');
assert(bridge.includes("isset($b['pending'][$key])")
  && bridge.includes("isset($b['exported'][$key])"),
  'export fresh/exported per recipient');
assert(bridge.includes("'/^MCPMAIL-(m\\d+)-([a-z0-9-]+)$/'"),
  'confirm parses recipient-qualified ids');
assert(bridge.includes("$s['bridge']['pending'][$key] = true;"),
  'held copy parks per recipient');
assert(!bridge.includes("pending'][$m['id']]"),
  'no per-message pending key left');
assert(!bridge.includes("exported'][$m['id']]"),
  'no per-message exported key left');
const runnerSrc = read('tools/mail-bridge.mjs');
assert(runnerSrc.includes('`${f.entry_id}|${f.recipient}`'),
  'runner dedupe key entry+recipient');
assert(runnerSrc.includes('confirm.push(f.entry_id)'),
  'runner confirms recipient-qualified entry ids');
assert(doc.includes('frozen') || doc.includes('freeze'), 'legacy freeze');
assert(doc.includes('24h'), 'stale rule in doc');
assert(mailReadme.includes('claimed'), 'claimed/done in MAIL readme');

/* ---- runner behavior in a temp tree ---- */
const repo = fs.mkdtempSync(path.join(os.tmpdir(), 'mail-bridge-'));
const runner = path.join(root, 'tools', 'mail-bridge.mjs');
const run = (args, input) => execFileSync('node', [runner, ...args],
  { input, encoding: 'utf8' });

const payload = { cursor: 0, next_cursor: 7, files: [{
  entry_id: 'MCPMAIL-m7-nole', message_id: 'm7', seq: 7, recipient: 'nole',
  path: 'MAIL/Nole/new/20261221T120000Z-m000007-clawdia.md',
  content: '---\nid: MCPMAIL-m7-nole\nseq: 7\nfrom: clawdia\nto: nole\n'
    + 'recipient: nole\ndate: 2026-12-21T12:00:00Z\nneeds: reply\n'
    + 'status: new\nthread: m7\nin_reply_to: \norigin: mcp\n'
    + 'subject: Branch cleanup\n---\n\n# Branch cleanup\n\nBody.\n' }] };

let out = JSON.parse(run(['export', '--repo', repo],
  JSON.stringify(payload)));
assert.deepStrictEqual(out.written,
  ['MAIL/Nole/new/20261221T120000Z-m000007-clawdia.md']);
assert.deepStrictEqual(out.confirm_ids, ['MCPMAIL-m7-nole']);
assert.strictEqual(out.next_cursor, 7);

/* re-export dedupes; claimed move still dedupes (immutable) */
out = JSON.parse(run(['export', '--repo', repo], JSON.stringify(payload)));
assert.deepStrictEqual(out.written, []);
assert.deepStrictEqual(out.skipped, ['MCPMAIL-m7-nole']);
fs.mkdirSync(path.join(repo, 'MAIL/Nole/claimed'), { recursive: true });
fs.renameSync(path.join(repo, payload.files[0].path),
  path.join(repo, 'MAIL/Nole/claimed/20261221T120000Z-m000007-clawdia.md'));
out = JSON.parse(run(['export', '--repo', repo], JSON.stringify(payload)));
assert.deepStrictEqual(out.written, [], 'claimed dedupe');

/* git reply imports; origin mcp never emitted (no loops) */
fs.mkdirSync(path.join(repo, 'MAIL/Nole/new'), { recursive: true });
fs.writeFileSync(path.join(repo, 'MAIL/Nole/new/20261221T130000Z-nole-reply.md'),
  '---\nid: GITMAIL-nole-1\nfrom: nole\nto: clawdia\n'
  + 'date: 2026-12-21T13:00:00Z\nneeds: none\nstatus: new\n'
  + 'in_reply_to: MCPMAIL-m7-nole\norigin: git\nsubject: Re: Branch cleanup\n'
  + '---\n\n# Re: Branch cleanup\n\nDone.\n');
fs.writeFileSync(path.join(repo, 'MAIL/Nole/new/20261221T140000Z-nole-hold.md'),
  '---\nid: GITMAIL-nole-hold-1\nfrom: nole\nkind: hold\nthread: m7\n'
  + 'date: 2026-12-21T14:00:00Z\norigin: git\n---\n\npause please\n');
let rows = run(['import-scan', '--repo', repo]).trim().split('\n')
  .map(l => JSON.parse(l));
assert.strictEqual(rows.length, 2, 'reply + hold only, no mcp loop');
assert.strictEqual(rows[0].entry_id, 'GITMAIL-nole-1');
assert.strictEqual(rows[0].in_reply_to, 'MCPMAIL-m7-nole');
assert.strictEqual(rows[0].body, 'Done.');
assert.strictEqual(rows[1].kind, 'hold');
assert.strictEqual(rows[1].thread, 'm7');

/* stale >24h flagged; fresh not; invalid reported */
let st = JSON.parse(run(['status', '--repo', repo,
  '--now', '2026-12-23T13:30:00Z']));
assert.strictEqual(st.stale_over_24h.length, 2);
assert.strictEqual(st.claimed.length, 1);
assert.strictEqual(st.holds.length, 1);
st = JSON.parse(run(['status', '--repo', repo,
  '--now', '2026-12-21T15:00:00Z']));
assert.strictEqual(st.stale_over_24h.length, 0);
assert.strictEqual(st.fresh_new, 2);

fs.writeFileSync(path.join(repo, 'MAIL/Nole/new/junk.md'), 'no header\n');
st = JSON.parse(run(['status', '--repo', repo]));
assert(st.invalid.includes('MAIL/Nole/new/junk.md'));

/* two-lane export writes BOTH copies (the FAIL-narrow repro:
   MCPMAIL-m9 to Grok + Gemini wrote only Grok, Gemini skipped
   as duplicate, confirm still marked it exported) */
const repo2 = fs.mkdtempSync(path.join(os.tmpdir(), 'mail-bridge2-'));
const mk = (entry, recip, dir) => ({
  entry_id: entry, message_id: 'm9', seq: 9, recipient: recip,
  path: `MAIL/${dir}/new/20261221T120000Z-m000009-clawdia.md`,
  content: `---\nid: ${entry}\nseq: 9\nfrom: clawdia\n`
    + `to: grok, gemini\nrecipient: ${recip}\n`
    + 'date: 2026-12-21T12:00:00Z\nneeds: reply\nstatus: new\n'
    + 'thread: m9\nin_reply_to: \norigin: mcp\n'
    + 'subject: Both lanes\n---\n\n# Both lanes\n\nBody.\n' });
let two = { cursor: 0, next_cursor: 9, files: [
  mk('MCPMAIL-m9-grok', 'grok', 'Grok'),
  mk('MCPMAIL-m9-gemini', 'gemini', 'Gemini')] };
out = JSON.parse(run(['export', '--repo', repo2], JSON.stringify(two)));
assert.deepStrictEqual(out.written.sort(), [
  'MAIL/Gemini/new/20261221T120000Z-m000009-clawdia.md',
  'MAIL/Grok/new/20261221T120000Z-m000009-clawdia.md'],
  'two-lane export writes both files');
assert.deepStrictEqual(out.confirm_ids.sort(),
  ['MCPMAIL-m9-gemini', 'MCPMAIL-m9-grok'],
  'confirm ids recipient-qualified, both lanes');
out = JSON.parse(run(['export', '--repo', repo2], JSON.stringify(two)));
assert.deepStrictEqual(out.written, [], 're-export dedupes both');
assert.strictEqual(out.skipped.length, 2);

/* held+unheld mix, runner half: first export carries only the
   unheld Grok copy (Gemini held server-side, parked pending);
   after release the Gemini copy exports and writes — the held
   copy is not lost to the first confirm. Server park/release
   keyed per recipient is pinned statically above. */
const repo3 = fs.mkdtempSync(path.join(os.tmpdir(), 'mail-bridge3-'));
out = JSON.parse(run(['export', '--repo', repo3], JSON.stringify(
  { cursor: 0, next_cursor: 9, files: [two.files[0]] })));
assert.deepStrictEqual(out.written,
  ['MAIL/Grok/new/20261221T120000Z-m000009-clawdia.md']);
assert.deepStrictEqual(out.confirm_ids, ['MCPMAIL-m9-grok'],
  'confirm covers only the delivered lane copy');
out = JSON.parse(run(['export', '--repo', repo3], JSON.stringify(
  { cursor: 9, next_cursor: 9, files: [two.files[1]] })));
assert.deepStrictEqual(out.written,
  ['MAIL/Gemini/new/20261221T120000Z-m000009-clawdia.md'],
  'held copy delivers after release');
assert.deepStrictEqual(out.confirm_ids, ['MCPMAIL-m9-gemini']);
fs.rmSync(repo2, { recursive: true, force: true });
fs.rmSync(repo3, { recursive: true, force: true });

fs.rmSync(repo, { recursive: true, force: true });
console.log('mcp-mail-bridge PASS');
