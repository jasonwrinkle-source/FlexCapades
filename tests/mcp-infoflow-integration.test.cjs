const fs = require('fs'), assert = require('assert');
const read = p => fs.readFileSync(p, 'utf8');
const mcp = read('site-tree/public_html/mcp/mcp.php');
const lib = read('site-tree/public_html/mcp/lib.php');
const ev = read('site-tree/public_html/mcp/evidence.php');
const info = read('site-tree/public_html/mcp/info.php');
// Wiring: mail + evidence + info on one branch family.
for (const s of ['...cap_mail_tool_defs()', '...cap_evidence_tool_defs()',
  '...cap_info_tool_defs()', 'cap_evidence_call($name, $args)',
  'cap_info_call($name, $args, $auth)']) assert(mcp.includes(s), s);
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
// Thin dispatcher: module routing lives in cap_module_call, and
// call_tool keeps headroom for the network line at restack.
assert(mcp.includes('function cap_module_call('), 'module helper');
const fnLines = (src, name) => {
  const start = src.indexOf(`function ${name}(`);
  const next = src.indexOf('\nfunction ', start + 1);
  return src.slice(start, next === -1 ? src.length : next).split('\n').length;
};
assert(fnLines(mcp, 'call_tool') <= 28,
  'call_tool thin + network headroom: ' + fnLines(mcp, 'call_tool'));
// Restack union (2026-12-21): mail+infoflow+network+private
// stack on one dispatcher; every module def spread exactly
// once, scopes unioned, network routed via cap_module_call.
for (const s of ['...cap_mail_tool_defs()', '...cap_evidence_tool_defs()',
  '...cap_info_tool_defs()', '...cap_net_tool_defs()',
  "['name' => 'answer_private_ask'"])
  assert.strictEqual(mcp.split(s).length - 1, 1, 'once: ' + s);
for (const s of ["'mail_send' => 'capades.write'",
  "'mail_inbox' => 'capades.read'", "'gap_report' => 'capades.write'",
  "'reason_source' => 'capades.read'", "'show_visual' => 'capades.write'",
  "'room_staff_thread' => 'capades.write'",
  "'guide_share' => 'capades.write'",
  "'host_announce' => 'capades.write'",
  "'cohost_finder' => 'capades.write'",
  "'answer_private_ask' => 'capades.write'"])
  assert.strictEqual(mcp.split(s).length - 1, 1, 'scope once: ' + s);
for (const s of ["require_once __DIR__ . '/mail.php'",
  "require_once __DIR__ . '/network.php'",
  "require_once __DIR__ . '/private-ask.php'",
  "require_once __DIR__ . '/lost-signal.php'",
  "require_once __DIR__ . '/pulse-signal.php'"])
  assert.strictEqual(lib.split(s).length - 1, 1, 'require once: ' + s);
const moduleFn = mcp.slice(mcp.indexOf('function cap_module_call('),
  mcp.indexOf('\nfunction call_tool('));
assert(moduleFn.includes('cap_net_call($name, $args, $auth)'),
  'network dispatched in cap_module_call');
assert(!mcp.slice(mcp.indexOf('\nfunction call_tool('),
  mcp.indexOf('\nfunction resources_list(')).includes('cap_net_call'),
  'call_tool carries no network line');
console.log('mcp-infoflow-integration PASS');
