const assert=require('node:assert/strict');const fs=require('node:fs');const test=require('node:test');
const cm=require('../app/js/modules/10h6-changed-mind.js');
test('narrative: own full, others aggregate, veil excluded',()=>{
 const e=(k,key,extra={})=>({kind:k,topicId:'trust',because:'words '+key,confirmed:true,audience:'group',participantKey:key,clientId:key+k,...extra});
 const all=[e('moved','me'),e('moved','a'),e('learned','b'),e('moved','c'),e('moved','v',{veiled:true,audience:'private'})];
 const art=cm.buildChangedMindArtifact(all,{viewerKey:'me'});
 assert.equal(art.own.length,1);assert.match(art.own[0].because,/words me/);
 const bands=cm.changedMindBands(all.filter(x=>x.participantKey!=='me'));
 assert.equal(bands[0].bands.moved,'about half');
});
test('narrative view wired',()=>{
 const src=fs.readFileSync('app/js/modules/10j-convergence.js','utf8');
 assert.match(src,/data-conv-narrative/);assert.match(src,/Who moved — and what reason/);
 assert.match(src,/Veiled stays yours alone/);assert.match(src,/participantKey: s\.me/);
 const prompt=fs.readFileSync('app/js/modules/10h43-sentinel-mcp-binding.js','utf8');
 assert.match(prompt,/who moved and what reason mattered/);assert.match(prompt,/Veiled moves are private/);
});
