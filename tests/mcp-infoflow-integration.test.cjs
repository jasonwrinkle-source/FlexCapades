const fs = require('fs'), assert = require('assert');
const read = p => fs.readFileSync(p, 'utf8');
const mcp = read('site-tree/public_html/mcp-server/mcp.php');
/* Phase 2 slice D: lib.php seams (oauth/rooms/ratings) read as one. */
const lib = read('site-tree/public_html/mcp-server/lib.php')
    + "\n" + read('site-tree/public_html/mcp-server/lib-oauth.php')
    + "\n" + read('site-tree/public_html/mcp-server/lib-rooms.php')
    + "\n" + read('site-tree/public_html/mcp-server/lib-ratings.php');
const ev = read('site-tree/public_html/mcp-server/evidence.php');
const info = read('site-tree/public_html/mcp-server/info.php');
// Refactor Phase 2 slice A: definitions join scope+handler in the
// tool registry; inline definitions live in tool-schema.php.
const registry = read('site-tree/public_html/mcp-server/tool-registry.php');
const schema = read('site-tree/public_html/mcp-server/tool-schema.php');
// Wiring: mail + evidence + info on one branch family.
for (const s of ['cap_mail_tool_defs()', 'cap_evidence_tool_defs()',
  'cap_info_tool_defs()', 'cap_evidence_call($name, $args)',
  "'handler' => 'cap_info_call'"]) assert(registry.includes(s), s);
for (const s of ["require_once __DIR__ . '/evidence.php'",
  "require_once __DIR__ . '/info.php'", 'function cap_record_visual_event',
  'function cap_visual_sync_state', "'visual_sync' => cap_visual_sync_state($room)"])
  assert(lib.includes(s), s);
// Evidence gate: adult/vanilla on both evidence tools.
assert(ev.includes('cap_evidence_gate($skin, $args[\'room_binding\'] ?? null)'));
assert(ev.includes('cap_require_adult_room_binding'));
// Citations are stored sidecar entries or null; never generated.
assert(ev.includes("'citation' => $r['citation']"), 'stored citation served');
assert(ev.includes('cap_citations'), 'sidecar loader');
assert(ev.includes('never invent'), 'no generated citations');
// Info tools present, threshold + guardrails pinned.
for (const n of ['show_visual', 'room_aggregate', 'define', 'session_artifact'])
  assert(info.includes(`'name' => '${n}'`), n);
assert(/threshold|suppressed/i.test(info), 'aggregate suppression');
assert(info.includes('group'), 'group-shared only aggregate');
assert(!/https?:\/\/(?!flex\.capades\.io|capades\.io)/.test(info),
  'no arbitrary external image/citation URLs');
for (const f of [ev, info]) {
  for (const line of f.split('\n'))
    assert(line.length <= 500, 'line >500 chars');
}
// Thin dispatcher: module routing is generated from the registry
// table (cap_module_call retired), call_tool is a thin wrapper.
assert(registry.includes('function cap_tool_dispatch('), 'generated dispatch');
assert(!mcp.includes('function cap_module_call('), 'cap_module_call retired');
const fnLines = (src, name) => {
  const start = src.indexOf(`function ${name}(`);
  const next = src.indexOf('\nfunction ', start + 1);
  return src.slice(start, next === -1 ? src.length : next).split('\n').length;
};
assert(fnLines(mcp, 'call_tool') <= 28,
  'call_tool thin registry wrapper: ' + fnLines(mcp, 'call_tool'));
// Restack union (2026-12-21), registry form: every module def
// source joined exactly once, scopes unioned in the table,
// network routed by handler row.
for (const s of ['cap_mail_tool_defs()', 'cap_evidence_tool_defs()',
  'cap_info_tool_defs()', 'cap_net_tool_defs()'])
  assert.strictEqual(registry.split(s).length - 1, 1, 'once: ' + s);
assert.strictEqual(schema.split("['name' => 'answer_private_ask'").length - 1, 1,
  'once: answer_private_ask def');
for (const s of ["'mail_send' => ['scope' => 'capades.write'",
  "'mail_inbox' => ['scope' => 'capades.read'", "'gap_report' => ['scope' => 'capades.write'",
  "'reason_source' => ['scope' => 'capades.read'", "'show_visual' => ['scope' => 'capades.write'",
  "'room_staff_thread' => ['scope' => 'capades.write'",
  "'guide_share' => ['scope' => 'capades.write'",
  "'host_announce' => ['scope' => 'capades.write'",
  "'cohost_finder' => ['scope' => 'capades.write'",
  "'answer_private_ask' => ['scope' => 'capades.write'"])
  assert.strictEqual(registry.split(s).length - 1, 1, 'scope once: ' + s);
for (const s of ["require_once __DIR__ . '/mail.php'",
  "require_once __DIR__ . '/network.php'",
  "require_once __DIR__ . '/private-ask.php'",
  "require_once __DIR__ . '/lost-signal.php'",
  "require_once __DIR__ . '/pulse-signal.php'"])
  assert.strictEqual(lib.split(s).length - 1, 1, 'require once: ' + s);
assert(registry.includes("'handler' => 'cap_net_call'"),
  'network dispatched by registry handler row');
assert(!mcp.slice(mcp.indexOf('\nfunction call_tool('),
  mcp.indexOf('\nfunction resources_list(')).includes('cap_net_call'),
  'call_tool carries no network line');
console.log('mcp-infoflow-integration PASS');
