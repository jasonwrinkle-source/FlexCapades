const assert=require('node:assert/strict');const fs=require('node:fs');const test=require('node:test');
test('structured record MCP schema, export, aggregate, private beats',()=>{
 const h=fs.readFileSync('app/js/modules/02j2-conversation-history.js','utf8');
 assert.match(h,/structured: \[\]/);assert.match(h,/sxRecordStructured/);
 assert.match(h,/sxStructuredExport/);assert.match(h,/sxStructuredAggregate/);
 assert.match(h,/"commitment","correction","question","fork"/);
 assert.match(h,/delete payload\.conversationHistory/); // share strips record+beats
 const reg=fs.readFileSync('site-tree/public_html/mcp-server/tool-registry.php','utf8');
 assert.match(reg,/'record_conversation' => \['scope' => 'capades\.write'/);
 assert.match(reg,/'conversation_record' => \['scope' => 'capades\.read'/);
 const sch=fs.readFileSync('site-tree/public_html/mcp-server/tool-schema.php','utf8');
 assert.match(sch,/'name' => 'record_conversation'/);
 assert.match(sch,/'enum' => \['commitment', 'correction', 'question', 'fork'\]/);
 const lib=fs.readFileSync('site-tree/public_html/mcp-server/mcp-record-tools-lib.php','utf8');
 assert.match(lib,/function tool_record_conversation/);
 assert.match(lib,/function tool_conversation_record/);
 assert.match(lib,/by_kind/);assert.match(lib,/private story beats never included/);
 const proto=fs.readFileSync('site-tree/public_html/mcp-server/sage-protocol.php','utf8');
 assert.match(proto,/'record' =>/);assert.match(proto,/record_conversation kind=/);
 const bind=fs.readFileSync('app/js/modules/10h43-sentinel-mcp-binding.js','utf8');
 assert.match(bind,/conversation_record/);assert.match(bind,/recordStructuredAsHost/);
 const mark=fs.readFileSync('app/js/modules/10h2b-sentinel-agenda-markers.js','utf8');
 assert.match(mark,/sxRecordStructured/);
});
