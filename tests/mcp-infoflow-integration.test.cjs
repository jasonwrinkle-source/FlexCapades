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
console.log('mcp-infoflow-integration PASS');
