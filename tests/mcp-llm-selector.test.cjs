const test=require('node:test'),assert=require('node:assert'),fs=require('node:fs');
for(const f of ['app/companion.html','site-tree/public_html/hosted/quickstart.html']){
 test(f+' MCP selector surfaces only chosen LLM',()=>{
  const s=fs.readFileSync(f,'utf8');
  assert.match(s,/data-mcp-llm-select/);
  assert.match(s,/<option value="chatgpt" selected>ChatGPT<\/option>/);
  for(const n of ['claude','chatgpt','gemini','grok','mistral','perplexity','muse']){
   const m=s.match(new RegExp('data-mcp-llm-panel="'+n+'"([^>]*)>'));
   assert.ok(m,n+' panel');
   if(n==='chatgpt') assert.ok(!m[1].includes('hidden'),'chatgpt visible default');
   else assert.ok(m[1].includes('hidden'),n+' hidden default');
  }
  assert.match(s,/Grok \*/);assert.match(s,/Mistral Vibe \*/);assert.match(s,/Preferred for 18\+ applications/);assert.match(s,/panel\.hidden=panel\.getAttribute\('data-mcp-llm-panel'\)!==v/);
 });
}
