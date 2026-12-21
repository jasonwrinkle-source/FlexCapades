const fs=require('fs'),assert=require('assert');
const ev=fs.readFileSync('site-tree/public_html/mcp/evidence.php','utf8');
const mcp=fs.readFileSync('site-tree/public_html/mcp/mcp.php','utf8');
assert(mcp.includes("require __DIR__ . '/evidence.php'"));
assert(mcp.includes('...cap_evidence_tool_defs()'));
assert(mcp.includes("cap_evidence_call($name, $args)"));
for(const n of ['reason_source','topic_evidence'])assert(ev.includes(`'name' => '${n}'`),n);
for(const c of ['holder_voice','design_hypothesis','context_only','unverified','thin','research_labelled','unlabelled'])
  assert(ev.includes(`'${c}'`),c);
assert(ev.includes("'citation' => null"));
assert(!/https?:\/\//.test(ev),'no generated citation URLs');
assert(ev.includes("'summary', 'full'")||ev.includes("['summary', 'full']"));
assert(ev.length<9000,'terse module');
console.log('mcp-evidence PASS');
