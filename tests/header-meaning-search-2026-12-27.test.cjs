const test=require('node:test'),assert=require('node:assert'),fs=require('node:fs');
const idx=JSON.parse(fs.readFileSync('site-tree/public_html/hosted/api/meaning-index.json','utf8'));
function stem(w){for(const s of['ingly','edly','ing','ed','es','s'])if(w.length>s.length+3&&w.endsWith(s))return w.slice(0,-s.length);return w}
function search(q,adultOk=false){
 const stop=new Set(idx.stop),vec={};
 for(const raw of q.toLowerCase().match(/[a-z][a-z'-]+/g)||[]){
  if(stop.has(raw)||raw.length<=2)continue;const w=stem(raw);
  if(idx.idf[w])vec[w]=(vec[w]||0)+idx.idf[w];
  if(idx.synonyms[w])vec[idx.synonyms[w]]=Math.max(vec[idx.synonyms[w]]||0,5);
 }
 const n=Math.sqrt(Object.values(vec).reduce((a,v)=>a+v*v,0))||1;
 for(const k in vec)vec[k]/=n;
 return idx.topics.filter(t=>adultOk||!t.adult)
  .map(t=>[Object.entries(t.vec).reduce((a,[k,v])=>a+(vec[k]||0)*v,0),t])
  .sort((a,b)=>b[0]-a[0]).slice(0,8).map(([,t])=>t);
}
test('index covers every map, results name map and address',()=>{
 assert.ok(idx.topics.length>2400);
 assert.equal(new Set(idx.topics.map(t=>t.skin)).size,38);
 for(const t of idx.topics){assert.ok(t.map&&t.address.endsWith('.capades.io')&&t.label&&t.id)}
});
test('a question finds its map by meaning',()=>{
 assert.ok(search('what do friends owe each other').slice(0,3).every(t=>t.skin==='philiacapades'));
 assert.ok(search('what happens after someone dies').slice(0,3).some(t=>['thanacapades','philiacapades'].includes(t.skin)));
 assert.ok(search('should I leave my hometown').slice(0,3).some(t=>t.skin==='topocapades'));
 assert.ok(search('why do I keep choosing unavailable people').slice(0,8).some(t=>t.skin==='philiacapades'));
});
test('vanilla law: adult topics only from the Sex map',()=>{
 assert.ok(search('erotic desire and arousal').every(t=>!t.adult));
 const php=fs.readFileSync('site-tree/public_html/hosted/api/meaning-search.php','utf8');
 assert.ok(php.includes("$adultOk = ($skin === 'sexcapades')"));
});
test('header field: scope toggle default This map, question expands, jump named',()=>{
 const head=fs.readFileSync('app/html/00-head.html','utf8');
 assert.ok(head.includes('placeholder="Find a topic, or ask a question"'));
 assert.ok(head.includes('id="searchScopeToggle"'));assert.ok(head.includes('>This map</button>'));
 const js=fs.readFileSync('app/js/modules/04-topic-picker.js','utf8');
 assert.ok(js.includes('sxSetSearchScope'));assert.ok(js.includes('isQuestion'));
 assert.ok(js.includes('/hosted/api/meaning-search.php'));
 assert.ok(js.includes('e.mapName'));assert.ok(js.includes('e.address'));
 assert.ok(js.includes('?topic=" + encodeURIComponent(e.id)'));
 assert.ok(js.includes('sxLandOnTopicParam'));
});
