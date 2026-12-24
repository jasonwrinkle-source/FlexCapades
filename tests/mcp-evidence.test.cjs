const fs=require('fs'),assert=require('assert');
const ev=fs.readFileSync('site-tree/public_html/mcp-server/evidence.php','utf8');
/* Phase 2 slice A: endpoint source = mcp.php + tool-schema.php + tool-registry.php. */
const mcp=fs.readFileSync('site-tree/public_html/mcp-server/mcp.php','utf8')
+fs.readFileSync('site-tree/public_html/mcp-server/tool-schema.php','utf8')
+fs.readFileSync('site-tree/public_html/mcp-server/tool-registry.php','utf8');
/* Phase 2 slice D: lib.php seams (oauth/rooms/ratings) read as one. */
const lib=fs.readFileSync('site-tree/public_html/mcp-server/lib.php','utf8')
    + "\n" + fs.readFileSync('site-tree/public_html/mcp-server/lib-oauth.php','utf8')
    + "\n" + fs.readFileSync('site-tree/public_html/mcp-server/lib-rooms.php','utf8')
    + "\n" + fs.readFileSync('site-tree/public_html/mcp-server/lib-ratings.php','utf8');
assert(lib.includes("require_once __DIR__ . '/evidence.php'"));
assert(ev.includes('cap_evidence_gate'),'adult/vanilla gate');
assert(ev.includes('cap_require_adult_room_binding'));
assert(mcp.includes('cap_evidence_tool_defs()'));
assert(mcp.includes("cap_evidence_call($name, $args)"));
for(const n of ['reason_source','topic_evidence'])assert(ev.includes(`'name' => '${n}'`),n);
for(const c of ['holder_voice','design_hypothesis','context_only','unverified','thin','research_labelled','unlabelled'])
  assert(ev.includes(`'${c}'`),c);
assert(ev.includes('cap_citations'),'sidecar loader');
assert(ev.includes('hosted/data/citations/'),'sidecar path');
assert(ev.includes("'citation' => $r['citation']"),'serves stored citation');
assert(ev.includes('cited_count'),'coverage counts');
assert(!ev.includes("$totals['cited']"),'totals_by_evidence_class pure class sums, no cited double-count');
assert(!/https?:\/\/(?!flex\.capades\.io\/hosted\/data\/citations)/.test(ev),
  'no generated citation URLs');
assert(ev.includes("'summary', 'full'")||ev.includes("['summary', 'full']"));
assert(ev.length<9000,'terse module');
console.log('mcp-evidence PASS');
